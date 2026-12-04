using System.Net;
using System.Net.Http.Json;
using BFCAI.Application.Features.Catalog;
using BFCAI.Application.Features.Courses;
using BFCAI.Application.Features.Instructor;
using BFCAI.Application.Features.Student;

namespace BFCAI.Api.IntegrationTests;

public class StudentTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private record Setup(HttpClient Student, string StudentEmail, int CourseId, int SectionId, int AssignmentId, HttpClient Instructor);

    private async Task<(HttpClient Client, string Email)> NewUserAsync(string role)
    {
        var admin = await factory.AsAdminAsync();
        var email = TestHelpers.UniqueEmail(role);
        await admin.PostAsJsonAsync("/api/admin/users", new { userName = email, email, role, fullName = role + " Y", password = "Pass@123" });
        return (await factory.AuthenticatedAsync(email, "Pass@123"), email);
    }

    /// <summary>Instructor builds a course (section + assignment + quiz with a question); a student is enrolled.</summary>
    private async Task<Setup> SetupAsync()
    {
        var (instructor, _) = await NewUserAsync("Instructor");
        using var form = new MultipartFormDataContent
        {
            { new StringContent($"SC {Guid.NewGuid():N}"), "CourseName" }, { new StringContent("d"), "Description" },
            { new StringContent("3"), "Credits" }, { new StringContent("https://e.com/v"), "DemoVideoUrl" },
            { new StringContent("2025-01-01"), "StartDate" }, { new StringContent("2025-02-01"), "EndDate" },
            { new StringContent("1"), "DepartmentId" }, { new ByteArrayContent([1]), "ImgCover", "c.png" },
        };
        var course = await (await instructor.PostAsync("/api/instructor/courses", form)).Content.ReadFromJsonAsync<CourseFormDto>();
        var section = await (await instructor.PostAsJsonAsync($"/api/instructor/courses/{course!.Id}/sections",
            new CurriculumSectionRequest("Week 1", "Intro"))).Content.ReadFromJsonAsync<CurriculumSectionDto>();

        using var hw = new MultipartFormDataContent
        {
            { new StringContent("HW"), "Title" }, { new StringContent("2025-05-01"), "DeadLine" }, { new ByteArrayContent([1]), "Content", "hw.pdf" },
        };
        var assignment = await (await instructor.PostAsync($"/api/instructor/sections/{section!.Id}/assignments", hw)).Content.ReadFromJsonAsync<AssignmentDto>();

        var quiz = await (await instructor.PostAsJsonAsync($"/api/instructor/sections/{section.Id}/quizzes",
            new QuizRequest("Q", DateTime.Today))).Content.ReadFromJsonAsync<CurriculumExamDto>();
        await instructor.PostAsJsonAsync($"/api/instructor/exams/{quiz!.Id}/questions",
            new QuestionRequest("1+1?", [new("2", true), new("3", false)]));

        var (student, email) = await NewUserAsync("Student");
        var admin = await factory.AsAdminAsync();
        await admin.PostAsJsonAsync("/api/admin/enrollments/by-email", new { email, courseId = course.Id });

        return new Setup(student, email, course.Id, section.Id, assignment!.Id, instructor);
    }

    [Fact]
    public async Task Dashboard_and_my_courses_list_the_enrolled_course()
    {
        var s = await SetupAsync();
        var dashboard = await s.Student.GetFromJsonAsync<StudentDashboardDto>("/api/student/dashboard");
        Assert.Contains(dashboard!.Courses, c => c.Id == s.CourseId);

        var mine = await s.Student.GetFromJsonAsync<List<MyCourseDto>>("/api/student/courses");
        Assert.Contains(mine!, c => c.Id == s.CourseId);
    }

    [Fact]
    public async Task Course_content_requires_enrollment()
    {
        var s = await SetupAsync();
        var (outsider, _) = await NewUserAsync("Student");

        Assert.Equal(HttpStatusCode.Forbidden, (await outsider.GetAsync($"/api/student/courses/{s.CourseId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await outsider.GetAsync($"/api/student/sections/{s.SectionId}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await s.Student.GetAsync($"/api/student/courses/{s.CourseId}")).StatusCode);
    }

    [Fact]
    public async Task Section_content_quiz_and_quick_access()
    {
        var s = await SetupAsync();
        var content = await s.Student.GetFromJsonAsync<SectionContentDto>($"/api/student/sections/{s.SectionId}");
        Assert.True(content!.HasQuiz);
        Assert.Null(Assert.Single(content.Assignments).Submission);

        var response = await s.Student.GetAsync($"/api/student/sections/{s.SectionId}/quiz");
        var raw = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("isCorrect", raw, StringComparison.OrdinalIgnoreCase); // answers are never sent
        var quiz = System.Text.Json.JsonSerializer.Deserialize<TakeExamDto>(raw, new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web));
        Assert.True(quiz!.IsQuiz);
        Assert.Equal(["2", "3"], Assert.Single(quiz.Questions).Choices.Select(c => c.Text));

        var quick = await s.Student.GetFromJsonAsync<QuickAccessDto>($"/api/student/courses/{s.CourseId}/quick-access");
        Assert.Single(quick!.Sections);
    }

    private static MultipartFormDataContent Solution(string? link = null, string? fileName = null)
    {
        var form = new MultipartFormDataContent();
        if (link is not null) form.Add(new StringContent(link), "Link");
        if (fileName is not null) form.Add(new ByteArrayContent([1, 2, 3]), "File", fileName);
        return form;
    }

    [Fact]
    public async Task Assignment_solution_file_or_link_replaced_until_graded()
    {
        var s = await SetupAsync();
        var url = $"/api/student/assignments/{s.AssignmentId}/submissions";

        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsync(url, Solution())).StatusCode); // nothing
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsync(url, Solution("https://github.com/me/hw", "hw.pdf"))).StatusCode); // both
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsync(url, Solution("not a link"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsync(url, Solution(fileName: "virus.exe"))).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await s.Student.PostAsync(url, Solution("https://github.com/me/hw"))).StatusCode);
        var mine = Assert.Single((await s.Student.GetFromJsonAsync<SectionContentDto>($"/api/student/sections/{s.SectionId}"))!.Assignments).Submission;
        Assert.Equal("https://github.com/me/hw", mine!.Content);
        Assert.False(mine.IsFile);
        Assert.True(mine.IsLate); // the deadline (2025-05-01) has passed: accepted and shown as late

        // Replaced by a file (allowed until it is graded)
        Assert.Equal(HttpStatusCode.NoContent, (await s.Student.PostAsync(url, Solution(fileName: "solution.zip"))).StatusCode);
        mine = Assert.Single((await s.Student.GetFromJsonAsync<SectionContentDto>($"/api/student/sections/{s.SectionId}"))!.Assignments).Submission;
        Assert.True(mine!.IsFile);
        Assert.StartsWith("/submissions/", mine.Content);

        // The instructor grades it (0-100); another instructor can't
        var submission = Assert.Single((await s.Instructor.GetFromJsonAsync<List<SubmissionDto>>($"/api/instructor/assignments/{s.AssignmentId}/submissions"))!);
        Assert.True(submission.IsLate);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Instructor.PutAsJsonAsync($"/api/instructor/submissions/{submission.Id}/grade",
            new GradeSubmissionRequest(101, null))).StatusCode);
        var (other, _) = await NewUserAsync("Instructor");
        Assert.Equal(HttpStatusCode.Forbidden, (await other.PutAsJsonAsync($"/api/instructor/submissions/{submission.Id}/grade",
            new GradeSubmissionRequest(10, null))).StatusCode);
        var graded = await (await s.Instructor.PutAsJsonAsync($"/api/instructor/submissions/{submission.Id}/grade",
            new GradeSubmissionRequest(85, "Good work"))).Content.ReadFromJsonAsync<SubmissionDto>();
        Assert.Equal(85, graded!.Grade);

        // Graded: the student sees the grade and can't change the solution any more
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsync(url, Solution("https://github.com/me/hw2"))).StatusCode);
        mine = Assert.Single((await s.Student.GetFromJsonAsync<SectionContentDto>($"/api/student/sections/{s.SectionId}"))!.Assignments).Submission;
        Assert.Equal(85, mine!.Grade);
        Assert.Equal("Good work", mine.Feedback);

        // Student work is never lost: the section and the assignment can't be deleted.
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Instructor.DeleteAsync($"/api/instructor/sections/{s.SectionId}")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Instructor.DeleteAsync($"/api/instructor/assignments/{s.AssignmentId}")).StatusCode);
    }

    [Fact]
    public async Task Section_quiz_is_graded_and_keeps_the_best_score()
    {
        var s = await SetupAsync();
        var quiz = await s.Student.GetFromJsonAsync<TakeExamDto>($"/api/student/sections/{s.SectionId}/quiz");
        var question = Assert.Single(quiz!.Questions);
        var right = question.Choices.Single(c => c.Text == "2").Id;
        var wrong = question.Choices.Single(c => c.Text == "3").Id;
        var url = $"/api/student/exams/{quiz.ExamId}/submissions";

        var first = await (await s.Student.PostAsJsonAsync(url, new SubmitExamRequest([new(question.Id, [wrong])]))).Content.ReadFromJsonAsync<ExamResultDto>();
        Assert.Equal(0, first!.Score);
        Assert.Equal([right], Assert.Single(first.Questions).CorrectChoiceIds); // correct answers shown after submitting

        var second = await (await s.Student.PostAsJsonAsync(url, new SubmitExamRequest([new(question.Id, [right])]))).Content.ReadFromJsonAsync<ExamResultDto>();
        Assert.Equal(100, second!.Score);

        var third = await (await s.Student.PostAsJsonAsync(url, new SubmitExamRequest([]))).Content.ReadFromJsonAsync<ExamResultDto>();
        Assert.Equal(0, third!.Score);
        Assert.Equal(100, third.BestScore); // unlimited attempts, best score kept

        var results = await s.Instructor.GetFromJsonAsync<List<ExamResultRowDto>>($"/api/instructor/exams/{quiz.ExamId}/results");
        Assert.Equal(100, Assert.Single(results!).Score);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Instructor.DeleteAsync($"/api/instructor/quizzes/{quiz.ExamId}")).StatusCode);
    }

    [Fact]
    public async Task Course_exam_opens_on_its_date_and_is_taken_once()
    {
        var s = await SetupAsync();
        var later = await (await s.Instructor.PostAsJsonAsync("/api/instructor/exams",
            new ExamRequest("Final", DateTime.Now.AddDays(7), s.CourseId))).Content.ReadFromJsonAsync<ExamDto>();
        var exam = await (await s.Instructor.PostAsJsonAsync("/api/instructor/exams",
            new ExamRequest("Midterm", DateTime.Now.AddDays(-1), s.CourseId))).Content.ReadFromJsonAsync<ExamDto>();
        await s.Instructor.PostAsJsonAsync($"/api/instructor/exams/{exam!.Id}/questions", new QuestionRequest("1+1?", [new("2", true), new("3", false)]));
        await s.Instructor.PostAsJsonAsync($"/api/instructor/exams/{exam.Id}/questions",
            new QuestionRequest("Even numbers?", [new("2", true), new("4", true), new("5", false)]));

        var list = (await s.Student.GetFromJsonAsync<List<StudentExamRowDto>>($"/api/student/courses/{s.CourseId}/exams"))!;
        Assert.Equal(["Midterm", "Final"], list.Select(e => e.Title)); // section quizzes are not listed here
        Assert.False(list.Single(e => e.Id == later!.Id).IsOpen);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.GetAsync($"/api/student/exams/{later!.Id}")).StatusCode);

        var take = await s.Student.GetFromJsonAsync<TakeExamDto>($"/api/student/exams/{exam.Id}");
        Assert.False(take!.IsQuiz);
        var q1 = take.Questions[0];
        var q2 = take.Questions[1];
        var answers = new SubmitExamRequest([
            new(q1.Id, [q1.Choices.Single(c => c.Text == "2").Id]),
            new(q2.Id, [q2.Choices.Single(c => c.Text == "2").Id]), // only one of the two correct answers -> wrong
        ]);
        var result = await (await s.Student.PostAsJsonAsync($"/api/student/exams/{exam.Id}/submissions", answers)).Content.ReadFromJsonAsync<ExamResultDto>();
        Assert.Equal(50, result!.Score);
        Assert.Equal(1, result.CorrectAnswers);

        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.PostAsJsonAsync($"/api/student/exams/{exam.Id}/submissions", answers)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Student.GetAsync($"/api/student/exams/{exam.Id}")).StatusCode);
        list = await s.Student.GetFromJsonAsync<List<StudentExamRowDto>>($"/api/student/courses/{s.CourseId}/exams");
        Assert.Equal(50, list!.Single(e => e.Id == exam.Id).Score);

        var (outsider, _) = await NewUserAsync("Student");
        Assert.Equal(HttpStatusCode.Forbidden, (await outsider.GetAsync($"/api/student/exams/{exam.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await s.Instructor.DeleteAsync($"/api/instructor/exams/{exam.Id}")).StatusCode);
    }

    [Fact]
    public async Task Progress_counts_the_videos_watched_to_the_end()
    {
        var s = await SetupAsync();
        var ids = new List<int>();
        foreach (var name in new[] { "a.mp4", "b.mp4" })
        {
            using var video = new MultipartFormDataContent { { new StringContent(name), "Title" }, { new ByteArrayContent([0, 1]), "Video", name } };
            ids.Add((await (await s.Instructor.PostAsync($"/api/instructor/sections/{s.SectionId}/videos", video))
                .Content.ReadFromJsonAsync<CurriculumVideoDto>())!.Id);
        }

        var progress = await (await s.Student.PostAsync($"/api/student/videos/{ids[0]}/complete", null)).Content.ReadFromJsonAsync<CourseProgressDto>();
        Assert.Equal(50, progress!.ProgressPercentage);
        progress = await (await s.Student.PostAsync($"/api/student/videos/{ids[0]}/complete", null)).Content.ReadFromJsonAsync<CourseProgressDto>();
        Assert.Equal(50, progress!.ProgressPercentage); // the same video counts once

        var mine = await s.Student.GetFromJsonAsync<List<MyCourseDto>>("/api/student/courses");
        Assert.Equal(50, mine!.Single(c => c.Id == s.CourseId).ProgressPercentage);
        Assert.Equal(50, (await s.Student.GetFromJsonAsync<CoursePlayerDto>($"/api/student/courses/{s.CourseId}"))!.ProgressPercentage);
        var content = await s.Student.GetFromJsonAsync<SectionContentDto>($"/api/student/sections/{s.SectionId}");
        Assert.True(content!.Videos.Single(v => v.Id == ids[0]).Watched);
        Assert.False(content.Videos.Single(v => v.Id == ids[1]).Watched);

        var (outsider, _) = await NewUserAsync("Student");
        Assert.Equal(HttpStatusCode.Forbidden, (await outsider.PostAsync($"/api/student/videos/{ids[1]}/complete", null)).StatusCode);
    }

    [Fact]
    public async Task Feedback_updates_course_rate_and_only_the_owner_can_change_it()
    {
        var s = await SetupAsync();
        var created = await (await s.Student.PostAsJsonAsync("/api/student/feedback",
            new FeedbackRequest(s.CourseId, null, 4, "Nice"))).Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var feedbackId = created.GetProperty("id").GetInt32();

        var details = await factory.CreateClient().GetFromJsonAsync<CourseDetailsDto>($"/api/catalog/courses/{s.CourseId}");
        Assert.Equal(4, details!.Rate);

        await s.Student.PutAsJsonAsync($"/api/student/feedback/{feedbackId}", new FeedbackRequest(s.CourseId, null, 2, "Changed"));
        details = await factory.CreateClient().GetFromJsonAsync<CourseDetailsDto>($"/api/catalog/courses/{s.CourseId}");
        Assert.Equal(2, details!.Rate);

        var (other, otherEmail) = await NewUserAsync("Student");
        Assert.Equal(HttpStatusCode.Forbidden, (await other.DeleteAsync($"/api/student/feedback/{feedbackId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await s.Student.DeleteAsync($"/api/student/feedback/{feedbackId}")).StatusCode);
    }

    [Fact]
    public async Task Instructors_cannot_use_the_student_api()
    {
        var (instructor, _) = await NewUserAsync("Instructor");
        Assert.Equal(HttpStatusCode.Forbidden, (await instructor.GetAsync("/api/student/dashboard")).StatusCode);
    }
}
