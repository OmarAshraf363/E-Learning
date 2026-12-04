using BFCAI.Api.Infrastructure;
using BFCAI.Application.Features.Student;
using FluentValidation;
using BFCAI.Domain.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BFCAI.Api.Controllers.Student;

/// <summary>Legacy Student area. Course content requires an enrollment (checked in the service).</summary>
[ApiController]
[Route("api/student")]
[Authorize(Roles = Roles.Student)]
public class StudentController(IStudentService service, IStudentExamService exams) : ControllerBase
{
    [HttpGet("dashboard")] public Task<StudentDashboardDto> Dashboard() => service.GetDashboardAsync();
    [HttpGet("courses")] public Task<List<MyCourseDto>> MyCourses() => service.GetMyCoursesAsync();
    [HttpGet("courses/{id:int}")] public Task<CoursePlayerDto> CoursePlayer(int id) => service.GetCoursePlayerAsync(id);
    [HttpGet("courses/{id:int}/quick-access")] public Task<QuickAccessDto> QuickAccess(int id) => service.GetQuickAccessAsync(id);
    [HttpGet("sections/{id:int}")] public Task<SectionContentDto> Section(int id) => service.GetSectionContentAsync(id);
    // ---- exams (second plan): section quizzes and course exams, graded automatically
    [HttpGet("sections/{id:int}/quiz")] public Task<TakeExamDto> Quiz(int id) => exams.GetSectionQuizAsync(id);
    [HttpGet("courses/{id:int}/exams")] public Task<List<StudentExamRowDto>> CourseExams(int id) => exams.GetCourseExamsAsync(id);
    [HttpGet("exams/{id:int}")] public Task<TakeExamDto> Exam(int id) => exams.GetExamAsync(id);
    [HttpPost("exams/{id:int}/submissions")]
    public Task<ExamResultDto> SubmitExam(int id, SubmitExamRequest request) => exams.SubmitAsync(id, request);

    /// <summary>Second plan: called when a video is watched to the end; returns the new course progress.</summary>
    [HttpPost("videos/{id:int}/complete")] public Task<CourseProgressDto> CompleteVideo(int id) => service.CompleteVideoAsync(id);

    [HttpPost("feedback")]
    public async Task<IActionResult> AddFeedback(FeedbackRequest request) => Ok(new { id = await service.AddFeedbackAsync(request) });

    [HttpPut("feedback/{id:int}")]
    public async Task<IActionResult> UpdateFeedback(int id, FeedbackRequest request)
    {
        await service.UpdateFeedbackAsync(id, request);
        return NoContent();
    }

    [HttpDelete("feedback/{id:int}")]
    public async Task<IActionResult> DeleteFeedback(int id)
    {
        await service.DeleteFeedbackAsync(id);
        return NoContent();
    }

    public record SolutionForm(string? Link, IFormFile? File);

    /// <summary>Second plan: a file or a link; can be replaced until the instructor grades it.</summary>
    [HttpPost("assignments/{id:int}/submissions")]
    [RequestSizeLimit(20_000_000)]
    public async Task<IActionResult> Submit(int id, [FromForm] SolutionForm form, [FromServices] IValidator<SubmitAssignmentRequest> validator)
    {
        var request = new SubmitAssignmentRequest(form.Link, form.File.ToFileUpload());
        await validator.ValidateAndThrowAsync(request);
        await service.SubmitAssignmentAsync(id, request);
        return NoContent();
    }
}
