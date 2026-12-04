using BFCAI.Application.Common.Models;
using BFCAI.Application.Features.Catalog;

namespace BFCAI.Application.Features.Student;

public record StudentCourseRowDto(int Id, string Name, DateTime? StartDate, DateTime? EndDate);
public record StudentScheduleDto(int CourseId, string CourseName, DateTime StartTime);
public record ReceivedFeedbackDto(int Id, string? ProviderName, string? ProviderPicture, DateTime Date, int? Rating, string Content);
public record RelatedPostDto(int Id, string Content, string? Attachment, DateTime CreatedAt, string? UserName, string? UserPicture, int? CommunityId);
public record SuggestedCommunityDto(int Id, string Name, string Description);

/// <summary>Legacy Student/DashBoard/Index (HomeStudentViewModels).</summary>
public record StudentDashboardDto(
    List<StudentCourseRowDto> Courses,
    List<StudentScheduleDto> Schedule,
    List<ReceivedFeedbackDto> Feedbacks,
    List<CourseCardDto> Recommendations,
    List<RelatedPostDto> Posts,
    List<SuggestedCommunityDto> Communities);

/// <summary>Legacy Student/Courses/Index card (+ the student's progress, see <see cref="CourseProgress"/>).</summary>
public record MyCourseDto(int Id, string Name, string? Cover, string? InstructorName, int? Rate, decimal ProgressPercentage);

/// <summary>Second plan: progress = videos watched to the end ÷ all videos in the course's sections.</summary>
public static class CourseProgress
{
    public static decimal Percent(int watched, int total) => total == 0 ? 0 : Math.Round(watched * 100m / total, 0);
}

public record CourseProgressDto(int CourseId, decimal ProgressPercentage);

public record SectionLinkDto(int Id, string Title);
public record CourseFeedbackDto(int Id, string? UserName, string? UserPicture, DateTime Date, int? Rating, string Content, bool IsMine);

/// <summary>Legacy Student/DashBoard/CourseProcess (+ the student's progress).</summary>
public record CoursePlayerDto(int CourseId, string CourseName, List<SectionLinkDto> Sections, List<CourseFeedbackDto> Feedbacks,
    decimal ProgressPercentage);

/// <summary>Watched = the student watched it to the end.</summary>
public record PlayerVideoDto(int Id, string Title, string Url, bool Watched);
public record PlayerResourceDto(int Id, string Title, string Url);

/// <summary>
/// The student's own solution. Content is the uploaded file path (IsFile) or a link.
/// IsLate = submitted after the deadline (accepted, second plan). Grade (0-100) and Feedback come from the instructor.
/// </summary>
public record MySubmissionDto(string Content, bool IsFile, DateTime SubmittedAt, bool IsLate, int? Grade, string Feedback);

/// <summary>Submission is null when the student has not submitted yet.</summary>
public record PlayerAssignmentDto(int Id, string Title, string Url, DateTime DeadLine, MySubmissionDto? Submission)
{
    /// <summary>Used in EF projections: the student's submissions are loaded as a list (works on SQL Server and SQLite).</summary>
    public static PlayerAssignmentDto Of(int id, string title, string url, DateTime deadLine, List<MySubmissionDto> mine)
        => new(id, title, url, deadLine, mine.FirstOrDefault());
}

/// <summary>Legacy Student/DashBoard/GetContent (one curriculum section).</summary>
public record SectionContentDto(
    int Id,
    string Title,
    string Content,
    List<PlayerVideoDto> Videos,
    List<PlayerResourceDto> Resources,
    List<PlayerAssignmentDto> Assignments,
    List<CourseFeedbackDto> Feedbacks,
    bool HasQuiz);


public record QuickAccessSectionDto(string Title, string Content, List<PlayerVideoDto> Videos, List<PlayerResourceDto> Resources, List<PlayerAssignmentDto> Assignments);

/// <summary>Legacy Student/DashBoard/QuickAccess.</summary>
public record QuickAccessDto(int CourseId, string CourseName, List<QuickAccessSectionDto> Sections);

/// <summary>Course feedback (CourseId) or section feedback (CourseCurriculumId).</summary>
public record FeedbackRequest(int? CourseId, int? CourseCurriculumId, int? Rating, string Content);

/// <summary>Second plan: the solution is a file or a link (exactly one of them).</summary>
public record SubmitAssignmentRequest(string? Link, FileUpload? File);
