using BFCAI.Application.Common.Exceptions;
using BFCAI.Application.Common.Interfaces;
using BFCAI.Domain.Entities;
using FluentValidation;

namespace BFCAI.Application.Features.Student;

public record ExamChoiceDto(int Id, string Text);
public record ExamQuestionDto(int Id, string QuestionText, List<ExamChoiceDto> Choices);

/// <summary>An exam / quiz to take (the correct answers are never sent). BestScore: the student's saved score.</summary>
public record TakeExamDto(int ExamId, string Title, bool IsQuiz, List<ExamQuestionDto> Questions, float? BestScore);

/// <summary>A course exam in the course player. IsOpen = the exam date has come.</summary>
public record StudentExamRowDto(int Id, string Title, DateTime ExamDate, int QuestionsCount, bool IsOpen, float? Score, DateTime? SubmittedAt);

public record ExamAnswerRequest(int QuestionId, List<int> ChoiceIds);
public record SubmitExamRequest(List<ExamAnswerRequest> Answers);

public record QuestionResultDto(int QuestionId, string QuestionText, List<ExamChoiceDto> Choices,
    List<int> SelectedChoiceIds, List<int> CorrectChoiceIds, bool IsCorrect);

/// <summary>Shown right after submitting: the score, the saved (best) score and the correct answers.</summary>
public record ExamResultDto(int ExamId, string Title, float Score, int CorrectAnswers, int TotalQuestions, float BestScore,
    List<QuestionResultDto> Questions);

public class SubmitExamRequestValidator : AbstractValidator<SubmitExamRequest>
{
    public SubmitExamRequestValidator() => RuleFor(x => x.Answers).NotNull();
}

/// <summary>
/// Second plan: the student takes the exams, graded automatically.
///  - Section quiz (Exam with a CurriculumId, shown after 25% of a video): unlimited attempts, the best score is kept.
///  - Course exam (Exam without a CurriculumId): one attempt, available from its ExamDate.
/// A question is correct only when the selected choices are exactly the correct ones.
/// Score = correct questions ÷ all questions × 100. One ExamSubmission row per student and exam.
/// </summary>
public interface IStudentExamService
{
    Task<TakeExamDto> GetSectionQuizAsync(int sectionId);
    Task<List<StudentExamRowDto>> GetCourseExamsAsync(int courseId);
    Task<TakeExamDto> GetExamAsync(int examId);
    Task<ExamResultDto> SubmitAsync(int examId, SubmitExamRequest request);
}

public class StudentExamService(IUnitOfWork unitOfWork, StudentAccess access) : IStudentExamService
{
    private IGenericRepository<Exam> Exams => unitOfWork.Repository<Exam>();
    private IGenericRepository<ExamSubmission> Submissions => unitOfWork.Repository<ExamSubmission>();

    public async Task<TakeExamDto> GetSectionQuizAsync(int sectionId)
    {
        await access.EnsureEnrolledInSectionAsync(sectionId);
        var examId = await Exams.SelectOneAsync(e => e.CurriculumId == sectionId, e => (int?)e.ExamID)
                     ?? throw new NotFoundException("Exam not found");
        return await LoadAsync(examId);
    }

    public async Task<List<StudentExamRowDto>> GetCourseExamsAsync(int courseId)
    {
        await access.EnsureEnrolledAsync(courseId);
        var me = access.StudentId;
        var now = DateTime.Now;
        return await Exams.SelectAsync(
            e => new StudentExamRowDto(e.ExamID, e.Title, e.ExamDate, e.Questions.Count, e.ExamDate <= now,
                e.ExamSubmissions.Where(s => s.StudentId == me).Select(s => (float?)s.Score).FirstOrDefault(),
                e.ExamSubmissions.Where(s => s.StudentId == me).Select(s => (DateTime?)s.SubmissionDate).FirstOrDefault()),
            e => e.CourseID == courseId && e.CurriculumId == null,
            q => q.OrderBy(e => e.ExamDate));
    }

    public async Task<TakeExamDto> GetExamAsync(int examId)
    {
        var exam = await EnsureCanTakeAsync(examId);
        return await LoadAsync(exam.ExamID);
    }

    public async Task<ExamResultDto> SubmitAsync(int examId, SubmitExamRequest request)
    {
        var exam = await EnsureCanTakeAsync(examId);
        var me = access.StudentId;

        var questions = await unitOfWork.Repository<Question>().SelectAsync(
            q => new
            {
                q.QuestionID, q.QuestionText,
                Choices = q.Choices.Select(c => new ExamChoiceDto(c.QuestionChoiceID, c.ChoiceText)).ToList(),
                Correct = q.Choices.Where(c => c.IsCorrect).Select(c => c.QuestionChoiceID).ToList(),
            },
            q => q.ExamID == examId, q => q.OrderBy(x => x.QuestionID));
        if (questions.Count == 0)
            throw new BadRequestException("This exam has no questions yet.");

        var answers = (request.Answers ?? []).GroupBy(a => a.QuestionId)
            .ToDictionary(g => g.Key, g => g.SelectMany(a => a.ChoiceIds ?? []).Distinct().ToList());

        var results = questions.Select(q =>
        {
            var selected = answers.GetValueOrDefault(q.QuestionID) ?? [];
            var isCorrect = q.Correct.Count > 0 && selected.Order().SequenceEqual(q.Correct.Order());
            return new QuestionResultDto(q.QuestionID, q.QuestionText, q.Choices, selected, q.Correct, isCorrect);
        }).ToList();

        var correct = results.Count(r => r.IsCorrect);
        var score = (float)Math.Round(correct * 100.0 / results.Count, 2);

        // One row per student and exam: a quiz keeps the best score, a course exam is saved once.
        var submission = await Submissions.GetOneAsync(s => s.ExamID == examId && s.StudentId == me, tracked: true);
        if (submission is null)
        {
            submission = new ExamSubmission { ExamID = examId, StudentId = me, Score = score, SubmissionDate = DateTime.Now };
            await Submissions.AddAsync(submission);
        }
        else if (score > submission.Score)
        {
            submission.Score = score;
            submission.SubmissionDate = DateTime.Now;
        }
        await unitOfWork.SaveChangesAsync();

        return new ExamResultDto(examId, exam.Title, score, correct, results.Count, submission.Score, results);
    }

    /// <summary>Enrolled; a course exam must be open (its date has come) and not taken yet.</summary>
    private async Task<Exam> EnsureCanTakeAsync(int examId)
    {
        var exam = await Exams.GetOneAsync(e => e.ExamID == examId) ?? throw new NotFoundException(nameof(Exam), examId);
        await access.EnsureEnrolledAsync(exam.CourseID);
        if (exam.CurriculumId is not null) return exam; // section quiz: any time, any number of attempts

        if (exam.ExamDate > DateTime.Now)
            throw new BadRequestException($"This exam opens on {exam.ExamDate:dd MMM yyyy HH:mm}.");
        var me = access.StudentId;
        if (await Submissions.AnyAsync(s => s.ExamID == examId && s.StudentId == me))
            throw new BadRequestException("You have already taken this exam.");
        return exam;
    }

    private async Task<TakeExamDto> LoadAsync(int examId)
    {
        var me = access.StudentId;
        return (await Exams.SelectOneAsync(e => e.ExamID == examId, e => new TakeExamDto(
            e.ExamID, e.Title, e.CurriculumId != null,
            e.Questions.OrderBy(q => q.QuestionID).Select(q => new ExamQuestionDto(q.QuestionID, q.QuestionText,
                q.Choices.OrderBy(c => c.QuestionChoiceID).Select(c => new ExamChoiceDto(c.QuestionChoiceID, c.ChoiceText)).ToList())).ToList(),
            e.ExamSubmissions.Where(s => s.StudentId == me).Select(s => (float?)s.Score).FirstOrDefault())))!;
    }
}
