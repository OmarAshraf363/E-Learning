using BFCAI.Application.Common.Exceptions;
using BFCAI.Application.Common.Interfaces;
using BFCAI.Domain.Entities;

namespace BFCAI.Application.Features.Student;

/// <summary>
/// Enrollment checks for the student area. Technical / security fix: legacy opened any course's
/// paid content without checking the enrollment.
/// </summary>
public class StudentAccess(IUnitOfWork unitOfWork, ICurrentUser currentUser)
{
    public string StudentId => currentUser.RequiredUserId;

    public async Task EnsureEnrolledAsync(int courseId)
    {
        if (!await unitOfWork.Repository<Course>().AnyAsync(c => c.CourseID == courseId))
            throw new NotFoundException(nameof(Course), courseId);
        var me = StudentId;
        if (!await unitOfWork.Repository<Enrollment>().AnyAsync(e => e.CourseID == courseId && e.StudentId == me))
            throw new ForbiddenException("You are not enrolled in this course.");
    }

    /// <summary>Returns the section's course id.</summary>
    public async Task<int> EnsureEnrolledInSectionAsync(int sectionId)
    {
        var courseId = await unitOfWork.Repository<CourseCurriculum>().SelectOneAsync(s => s.CourseCurriculumID == sectionId, s => (int?)s.CourseID)
                       ?? throw new NotFoundException("Curriculum", sectionId);
        await EnsureEnrolledAsync(courseId);
        return courseId;
    }
}
