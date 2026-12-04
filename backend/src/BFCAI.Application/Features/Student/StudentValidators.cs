using BFCAI.Application.Common.Models;
using FluentValidation;

namespace BFCAI.Application.Features.Student;

public class FeedbackRequestValidator : AbstractValidator<FeedbackRequest>
{
    public FeedbackRequestValidator()
    {
        RuleFor(x => x.Content).NotEmpty();
        RuleFor(x => x.Rating).InclusiveBetween(1, 5).When(x => x.Rating is not null);
        RuleFor(x => x).Must(x => x.CourseId is not null || x.CourseCurriculumId is not null)
            .WithMessage("Feedback must target a course or a curriculum section.");
    }
}

public class SubmitAssignmentRequestValidator : AbstractValidator<SubmitAssignmentRequest>
{
    /// <summary>Second plan: a file or a link (http / https), not both.</summary>
    public SubmitAssignmentRequestValidator()
    {
        RuleFor(x => x).Must(x => string.IsNullOrWhiteSpace(x.Link) != (x.File is null))
            .WithName("Solution").WithMessage("Upload a file or enter a link (one of them).");
        RuleFor(x => x.Link!).Must(BeHttpUrl).When(x => !string.IsNullOrWhiteSpace(x.Link))
            .WithMessage("Please enter a valid link (http or https).");
        RuleFor(x => x.File!).Must(f => FileRules.HasAllowedExtension(f, FileRules.SolutionExtensions))
            .When(x => x.File is not null)
            .WithMessage($"Allowed files: {string.Join(", ", FileRules.SolutionExtensions)}.");
        RuleFor(x => x.File!.Length).LessThanOrEqualTo(FileRules.AssignmentMaxBytes)
            .When(x => x.File is not null).WithName("File").WithMessage("The file must be 10 MB or less.");
    }

    private static bool BeHttpUrl(string link)
        => Uri.TryCreate(link.Trim(), UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}
