namespace BFCAI.Domain.Entities;

/// <summary>
/// A video the student watched to the end (second plan). The course progress is
/// watched videos ÷ all the videos in the course's sections.
/// </summary>
public class StudentVideoProgress
{
    public int Id { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public ApplicationUser? Student { get; set; }
    public int CourseVideoID { get; set; }
    public CourseVideo? CourseVideo { get; set; }
    public DateTime CompletedAt { get; set; }
}
