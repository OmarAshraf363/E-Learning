using BFCAI.Application.Common;
using BFCAI.Application.Common.Exceptions;
using BFCAI.Application.Common.Interfaces;
using BFCAI.Application.Features.Catalog;
using BFCAI.Domain.Entities;

namespace BFCAI.Application.Features.Student;

/// <summary>Legacy Student area (DashBoard, Courses, StudentAssinment controllers).</summary>
public interface IStudentService
{
    Task<StudentDashboardDto> GetDashboardAsync();
    Task<List<MyCourseDto>> GetMyCoursesAsync();
    Task<CoursePlayerDto> GetCoursePlayerAsync(int courseId);
    Task<SectionContentDto> GetSectionContentAsync(int sectionId);
    Task<QuickAccessDto> GetQuickAccessAsync(int courseId);
    Task<int> AddFeedbackAsync(FeedbackRequest request);
    Task UpdateFeedbackAsync(int id, FeedbackRequest request);
    Task DeleteFeedbackAsync(int id);
    Task SubmitAssignmentAsync(int assignmentId, SubmitAssignmentRequest request);
    /// <summary>Second plan: the student watched the video to the end; returns the new course progress.</summary>
    Task<CourseProgressDto> CompleteVideoAsync(int videoId);
}

public class StudentService(IUnitOfWork unitOfWork, StudentAccess access, ICatalogService catalog, IFileStorage files) : IStudentService
{
    private const string SubmissionsFolder = "submissions";

    private string Me => access.StudentId;

    public async Task<StudentDashboardDto> GetDashboardAsync()
    {
        var me = Me;
        var courses = await unitOfWork.Repository<Enrollment>().SelectAsync(
            e => new StudentCourseRowDto(e.Course!.CourseID, e.Course.CourseName, e.Course.StartDate, e.Course.EndDate),
            e => e.StudentId == me && e.Course != null);
        var courseIds = courses.Select(c => c.Id).Distinct().ToList();

        var schedule = await unitOfWork.Repository<ClassSchedule>().SelectAsync(
            s => new StudentScheduleDto(s.CourseId, s.Course.CourseName, s.StartTime),
            s => courseIds.Contains(s.CourseId), q => q.OrderBy(s => s.StartTime));

        var feedbacks = await unitOfWork.Repository<Feedback>().SelectAsync(
            f => new ReceivedFeedbackDto(f.FeedbackID, f.ProviderUser!.FullName, f.ProviderUser.Picture, f.FeedbackDate, f.Rating, f.Content),
            f => f.TargetStudentUserId == me);

        // Legacy PostService.GetRelatedPostsByKeyWordsAsync: posts sharing a keyword with the student's courses.
        var keywords = (await unitOfWork.Repository<KeyWord>().SelectAsync(
            k => k.Name.ToLower(), k => k.CourseId != null && courseIds.Contains(k.CourseId.Value))).Distinct().ToList();
        var posts = keywords.Count == 0
            ? []
            : await unitOfWork.Repository<Post>().SelectAsync(
                p => new RelatedPostDto(p.Id, p.Content, p.Attachment, p.CreatedAt, p.User.UserName, p.User.Picture, p.CommunityId),
                p => p.KeyWords.Any(k => keywords.Contains(k.Name.ToLower())),
                q => q.OrderByDescending(p => p.CreatedAt));

        var communityIds = posts.Where(p => p.CommunityId != null).Select(p => p.CommunityId!.Value).Distinct().ToList();
        var communities = await unitOfWork.Repository<Community>().SelectAsync(
            c => new SuggestedCommunityDto(c.Id, c.Name, c.Description), c => communityIds.Contains(c.Id));

        return new StudentDashboardDto(courses, schedule, feedbacks, await catalog.GetRecommendationsAsync(me), posts, communities);
    }

    /// <summary>
    /// Technical fix: legacy loaded every student's progress rows (ViewBag.prog).
    /// Second plan: the progress is calculated from the videos the student watched to the end.
    /// </summary>
    public async Task<List<MyCourseDto>> GetMyCoursesAsync()
    {
        var me = Me;
        var rows = await unitOfWork.Repository<Enrollment>().SelectAsync(
            e => new
            {
                e.Course!.CourseID, e.Course.CourseName, e.Course.ImgCover, e.Course.Rate,
                InstructorName = e.Course.Instructor != null ? e.Course.Instructor.FullName : null,
                Total = e.Course.CourseVideos.Count(v => v.CourseCurriculumID != null),
                Watched = e.Course.CourseVideos.Count(v => v.CourseCurriculumID != null && v.Progresses.Any(p => p.StudentId == me)),
            },
            e => e.StudentId == me && e.Course != null);

        return rows.Select(r => new MyCourseDto(r.CourseID, r.CourseName, FilePaths.Cover(r.ImgCover), r.InstructorName, r.Rate,
            CourseProgress.Percent(r.Watched, r.Total))).ToList();
    }

    public async Task<CoursePlayerDto> GetCoursePlayerAsync(int courseId)
    {
        await access.EnsureEnrolledAsync(courseId);
        var me = Me;
        var player = (await unitOfWork.Repository<Course>().SelectOneAsync(c => c.CourseID == courseId, c => new CoursePlayerDto(
            c.CourseID, c.CourseName,
            c.CourseCurricula.OrderBy(s => s.SortOrder).ThenBy(s => s.CourseCurriculumID).Select(s => new SectionLinkDto(s.CourseCurriculumID, s.Title)).ToList(),
            c.Feedbacks.OrderByDescending(f => f.FeedbackDate).Select(f => new CourseFeedbackDto(f.FeedbackID, f.ProviderUser!.FullName,
                f.ProviderUser.Picture, f.FeedbackDate, f.Rating, f.Content, f.ProviderUserId == me)).ToList(),
            0)))!;
        return player with { ProgressPercentage = await GetProgressAsync(courseId) };
    }

    public async Task<SectionContentDto> GetSectionContentAsync(int sectionId)
    {
        await access.EnsureEnrolledInSectionAsync(sectionId);
        var me = Me;
        return (await unitOfWork.Repository<CourseCurriculum>().SelectOneAsync(s => s.CourseCurriculumID == sectionId, s => new SectionContentDto(
            s.CourseCurriculumID, s.Title, s.Content,
            s.CourseVideos.Select(v => new PlayerVideoDto(v.CourseVideoID, v.VideoTitle, v.VideoURL, v.Progresses.Any(p => p.StudentId == me))).ToList(),
            s.CourseResources.Select(r => new PlayerResourceDto(r.CourseResourceID, r.ResourceTitle, r.ResourceURL)).ToList(),
            // Technical fix: legacy marked an assignment "Submitted" when ANY student had submitted it.
            s.Assignments.Select(a => PlayerAssignmentDto.Of(a.AssignmentID, a.Title, a.Content, a.DeadLine,
                a.Submissions.Where(x => x.ApplicationUserID == me)
                    .Select(x => new MySubmissionDto(x.Content, x.Content.StartsWith("/" + SubmissionsFolder + "/"), x.SubmissionDate,
                        x.SubmissionDate > x.Assignment!.DeadLine, x.Grade, x.Feedback))
                    .ToList())).ToList(),
            s.Feedbacks.Select(f => new CourseFeedbackDto(f.FeedbackID, f.ProviderUser!.UserName, f.ProviderUser.Picture,
                f.FeedbackDate, f.Rating, f.Content, f.ProviderUserId == me)).ToList(),
            s.Exams.Any())))!;
    }

    public async Task<QuickAccessDto> GetQuickAccessAsync(int courseId)
    {
        await access.EnsureEnrolledAsync(courseId);
        var me = Me;
        return (await unitOfWork.Repository<Course>().SelectOneAsync(c => c.CourseID == courseId, c => new QuickAccessDto(
            c.CourseID, c.CourseName,
            c.CourseCurricula.OrderBy(s => s.SortOrder).ThenBy(s => s.CourseCurriculumID).Select(s => new QuickAccessSectionDto(s.Title, s.Content,
                s.CourseVideos.Select(v => new PlayerVideoDto(v.CourseVideoID, v.VideoTitle, v.VideoURL, v.Progresses.Any(p => p.StudentId == me))).ToList(),
                s.CourseResources.Select(r => new PlayerResourceDto(r.CourseResourceID, r.ResourceTitle, r.ResourceURL)).ToList(),
                s.Assignments.Select(a => PlayerAssignmentDto.Of(a.AssignmentID, a.Title, a.Content, a.DeadLine,
                    a.Submissions.Where(x => x.ApplicationUserID == me)
                        .Select(x => new MySubmissionDto(x.Content, x.Content.StartsWith("/" + SubmissionsFolder + "/"), x.SubmissionDate,
                            x.SubmissionDate > x.Assignment!.DeadLine, x.Grade, x.Feedback))
                        .ToList())).ToList())).ToList())))!;
    }

    public async Task<int> AddFeedbackAsync(FeedbackRequest request)
    {
        await EnsureFeedbackTargetAsync(request);
        var feedback = new Feedback
        {
            CourseId = request.CourseId,
            CourseCurriculumId = request.CourseCurriculumId,
            Rating = request.Rating,
            Content = request.Content,
            ProviderUserId = Me, // technical fix: legacy trusted a hidden form field
            FeedbackDate = DateTime.Now,
        };
        await unitOfWork.Repository<Feedback>().AddAsync(feedback);
        await unitOfWork.SaveChangesAsync();
        await RecalculateCourseRateAsync(feedback.CourseId);
        return feedback.FeedbackID;
    }

    public async Task UpdateFeedbackAsync(int id, FeedbackRequest request)
    {
        var feedback = await GetOwnFeedbackAsync(id);
        feedback.Rating = request.Rating;
        feedback.Content = request.Content;
        await unitOfWork.SaveChangesAsync();
        await RecalculateCourseRateAsync(feedback.CourseId);
    }

    /// <summary>Technical fix: legacy deleted any feedback by id and then redirected to a URL taken from the query string.</summary>
    public async Task DeleteFeedbackAsync(int id)
    {
        var feedback = await GetOwnFeedbackAsync(id);
        unitOfWork.Repository<Feedback>().Delete(feedback);
        await unitOfWork.SaveChangesAsync();
        await RecalculateCourseRateAsync(feedback.CourseId);
    }

    /// <summary>
    /// Legacy StudentAssinmentController.UploadSoluation (the legacy form posted to a controller that did
    /// not have this action, so it never worked). Second plan:
    ///  - the solution is a file or a link;
    ///  - a late solution is accepted (shown as late, nothing is stored for it);
    ///  - the student can replace the solution until the instructor grades it.
    /// </summary>
    public async Task SubmitAssignmentAsync(int assignmentId, SubmitAssignmentRequest request)
    {
        var sectionId = await unitOfWork.Repository<Assignment>().SelectOneAsync(a => a.AssignmentID == assignmentId, a => (int?)a.CourseCurriculumID)
                        ?? throw new NotFoundException(nameof(Assignment), assignmentId);
        await access.EnsureEnrolledInSectionAsync(sectionId);

        var me = Me;
        var submissions = unitOfWork.Repository<AssignmentSubmission>();
        var submission = await submissions.GetOneAsync(s => s.AssignmentID == assignmentId && s.ApplicationUserID == me, tracked: true);
        if (submission?.Grade is not null)
            throw new BadRequestException("Your solution has already been graded, so it can't be changed.");

        var content = request.File is null
            ? request.Link!.Trim()
            : $"/{SubmissionsFolder}/{await files.SaveAsync(request.File, SubmissionsFolder, $"{Guid.NewGuid()}{request.File.Extension}")}";

        var oldFile = submission?.Content;
        if (submission is null)
        {
            submission = new AssignmentSubmission { AssignmentID = assignmentId, ApplicationUserID = me };
            await submissions.AddAsync(submission);
        }
        submission.Content = content;
        submission.SubmissionDate = DateTime.Now;
        await unitOfWork.SaveChangesAsync();

        // The replaced solution file is deleted.
        if (oldFile is not null && oldFile != content && oldFile.StartsWith($"/{SubmissionsFolder}/"))
            await files.DeleteAsync(oldFile);
    }

    public async Task<CourseProgressDto> CompleteVideoAsync(int videoId)
    {
        var video = await unitOfWork.Repository<CourseVideo>().SelectOneAsync(v => v.CourseVideoID == videoId,
                        v => new { v.CourseID, v.CourseCurriculumID })
                    ?? throw new NotFoundException(nameof(CourseVideo), videoId);
        await access.EnsureEnrolledAsync(video.CourseID);

        var me = Me;
        var watched = unitOfWork.Repository<StudentVideoProgress>();
        if (!await watched.AnyAsync(p => p.StudentId == me && p.CourseVideoID == videoId))
        {
            await watched.AddAsync(new StudentVideoProgress { StudentId = me, CourseVideoID = videoId, CompletedAt = DateTime.Now });
            await unitOfWork.SaveChangesAsync();
        }

        var percent = await GetProgressAsync(video.CourseID);

        // Also kept in the legacy StudentCourseProgress table (the old MVC reads it).
        var progresses = unitOfWork.Repository<StudentCourseProgress>();
        var row = await progresses.GetOneAsync(p => p.StudentId == me && p.CourseId == video.CourseID, tracked: true);
        if (row is null)
        {
            row = new StudentCourseProgress { StudentId = me, CourseId = video.CourseID };
            await progresses.AddAsync(row);
        }
        row.ProgressPercentage = percent;
        row.LastUpdated = DateTime.Now;
        await unitOfWork.SaveChangesAsync();

        return new CourseProgressDto(video.CourseID, percent);
    }

    // ---------------------------------------------------------------- helpers

    /// <summary>Videos of the course's sections watched to the end ÷ all of them.</summary>
    private async Task<decimal> GetProgressAsync(int courseId)
    {
        var me = Me;
        var counts = await unitOfWork.Repository<Course>().SelectOneAsync(c => c.CourseID == courseId, c => new
        {
            Total = c.CourseVideos.Count(v => v.CourseCurriculumID != null),
            Watched = c.CourseVideos.Count(v => v.CourseCurriculumID != null && v.Progresses.Any(p => p.StudentId == me)),
        });
        return counts is null ? 0 : CourseProgress.Percent(counts.Watched, counts.Total);
    }

    private async Task EnsureFeedbackTargetAsync(FeedbackRequest request)
    {
        if (request.CourseId is { } courseId) await access.EnsureEnrolledAsync(courseId);
        if (request.CourseCurriculumId is { } sectionId) await access.EnsureEnrolledInSectionAsync(sectionId);
    }

    private async Task<Feedback> GetOwnFeedbackAsync(int id)
    {
        var feedback = await unitOfWork.Repository<Feedback>().GetOneAsync(f => f.FeedbackID == id, tracked: true)
                       ?? throw new NotFoundException(nameof(Feedback), id);
        if (feedback.ProviderUserId != Me) throw new ForbiddenException();
        return feedback;
    }

    /// <summary>Legacy CourseService.EditRatingCourseBasedOnReviews: Course.Rate = (int) average rating.</summary>
    private async Task RecalculateCourseRateAsync(int? courseId)
    {
        if (courseId is null) return;
        var ratings = await unitOfWork.Repository<Feedback>().SelectAsync(f => f.Rating, f => f.CourseId == courseId && f.Rating != null);
        var course = await unitOfWork.Repository<Course>().GetOneAsync(c => c.CourseID == courseId, tracked: true);
        if (course is null) return;

        course.Rate = ratings.Count == 0 ? null : (int)ratings.Average(r => r!.Value);
        await unitOfWork.SaveChangesAsync();
    }
}
