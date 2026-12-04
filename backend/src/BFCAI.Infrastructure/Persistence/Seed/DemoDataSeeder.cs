using System.Net;
using System.Text;
using BFCAI.Application.Common.Interfaces;
using BFCAI.Application.Common.Models;
using BFCAI.Domain.Constants;
using BFCAI.Domain.Entities;
using BFCAI.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace BFCAI.Infrastructure.Persistence.Seed;

/// <summary>
/// Demo data for trying every part of the app (runs once: skipped when the demo instructor exists).
/// Only adds rows; existing data (e.g. from the MVC app) is never changed.
/// Dates are relative to "now", so open/closed exams and late/on-time deadlines always make sense.
///
/// Ready accounts (password for all: <see cref="Password"/>):
///   admin@bfcai.com, instructor@bfcai.com, student@bfcai.com
/// + extra users so lists have data: sara.instructor@bfcai.com, ahmed/mona/youssef/nour@bfcai.com.
/// </summary>
public class DemoDataSeeder(IServiceProvider services, ILogger logger)
{
    public const string Password = "Bfcai@123";
    public const string AdminEmail = "admin@bfcai.com";
    public const string InstructorEmail = "instructor@bfcai.com";
    public const string StudentEmail = "student@bfcai.com";

    private readonly AppDbContext _db = services.GetRequiredService<AppDbContext>();
    private readonly UserManager<ApplicationUser> _users = services.GetRequiredService<UserManager<ApplicationUser>>();
    private readonly IFileStorage _files = services.GetRequiredService<IFileStorage>();
    private readonly DateTime _now = DateTime.Now;
    private byte[]? _video;

    public async Task SeedAsync()
    {
        if (await _users.FindByEmailAsync(InstructorEmail) is not null)
        {
            logger.LogInformation("Demo data already seeded.");
            return;
        }

        // ---------- lookups ----------
        var year = await AcademicYearAsync("2025-2026");
        await AcademicYearAsync("2026-2027");

        var cs = await DepartmentAsync("Computer Science", "Programming, software engineering and web development.", "#4f46e5", "#7c3aed");
        var ai = await DepartmentAsync("Artificial Intelligence", "Machine learning, data science and intelligent systems.", "#0891b2", "#22c55e");
        var isDept = await DepartmentAsync("Information Systems", "Databases, business analysis and information management.", "#ea580c", "#facc15");
        var ee = await DepartmentAsync("Electrical Engineering", "Circuits, electronics and embedded systems.", "#be123c", "#f97316");

        var web = await TrackAsync("Full-Stack Web Development", "Build modern web apps from the database to the browser.", "#4338ca", "#06b6d4");
        var data = await TrackAsync("Data Science & AI", "From Python and statistics to machine learning models.", "#047857", "#84cc16");
        var embedded = await TrackAsync("Embedded Systems", "Program microcontrollers and build smart devices.", "#9f1239", "#f59e0b");

        var hall = new Room { Name = "Hall A", Capacity = 120 };
        var lab = new Room { Name = "Lab 305", Capacity = 30 };
        _db.AddRange(hall, lab);
        await _db.SaveChangesAsync();

        // ---------- users ----------
        await UserAsync(AdminEmail, "Platform Admin", Roles.Admin);
        var inst = await UserAsync(InstructorEmail, "Dr. Omar Khaled", Roles.Instructor, cs.DepartmentID,
            job: "Senior software engineer and lecturer in web development.");
        var sara = await UserAsync("sara.instructor@bfcai.com", "Dr. Sara Hassan", Roles.Instructor, ai.DepartmentID,
            job: "Machine learning researcher and data science lecturer.");
        var student = await UserAsync(StudentEmail, "Ali Mahmoud", Roles.Student, cs.DepartmentID, year.AcademicYearID, gpa: 3.4m);
        var ahmed = await UserAsync("ahmed@bfcai.com", "Ahmed Samir", Roles.Student, cs.DepartmentID, year.AcademicYearID, gpa: 3.1m);
        var mona = await UserAsync("mona@bfcai.com", "Mona Adel", Roles.Student, ai.DepartmentID, year.AcademicYearID, gpa: 3.8m);
        var youssef = await UserAsync("youssef@bfcai.com", "Youssef Tarek", Roles.Student, isDept.DepartmentID, year.AcademicYearID, gpa: 2.9m);
        var nour = await UserAsync("nour@bfcai.com", "Nour Ehab", Roles.Student, ai.DepartmentID, year.AcademicYearID, gpa: 3.5m);

        // ---------- courses (each with sections, videos, references, assignments, a quiz and 2 exams) ----------
        var angular = await CourseAsync("Angular from Zero to Hero", "Build fast single-page apps with Angular: components, signals, routing, forms and HTTP.",
            49, cs, web, inst, "#dd0031", "#c3002f",
            ["Angular", "TypeScript", "Frontend"],
            ["Build standalone components with signals", "Use routing, guards and lazy loading", "Call REST APIs with HttpClient"],
            ["Components & templates", "Signals & state", "Routing", "Reactive forms"],
            [("Getting Started", "Install the CLI and create your first app"), ("Components & Signals", "Build reusable UI with signals"), ("Routing & HTTP", "Navigate between pages and call APIs")],
            [("Angular docs", "https://angular.dev"), ("TypeScript handbook", "https://www.typescriptlang.org/docs/")]);
        var webApi = await CourseAsync("ASP.NET Core Web API", "Design and build secure REST APIs with ASP.NET Core, EF Core and JWT.",
            59, cs, web, inst, "#512bd4", "#7c3aed",
            ["ASP.NET", "C#", "Backend"],
            ["Design clean REST endpoints", "Store data with EF Core", "Secure the API with JWT"],
            ["Controllers & routing", "EF Core", "Validation", "Authentication"],
            [("REST Basics", "HTTP verbs, status codes and resources"), ("Data with EF Core", "DbContext, migrations and LINQ"), ("Security", "JWT, roles and policies")],
            [("ASP.NET Core docs", "https://learn.microsoft.com/aspnet/core"), ("EF Core docs", "https://learn.microsoft.com/ef/core")]);
        var sql = await CourseAsync("Databases with SQL Server", "Model data, write SQL queries and tune a relational database.",
            39, isDept, web, inst, "#b91c1c", "#f97316",
            ["SQL", "Database"],
            ["Design normalized tables", "Write joins and aggregates", "Use indexes wisely"],
            ["ER modeling", "Queries & joins", "Indexes", "Transactions"],
            [("Data Modeling", "Entities, relations and keys"), ("Querying", "SELECT, JOIN and GROUP BY"), ("Performance", "Indexes and execution plans")],
            [("SQL Server docs", "https://learn.microsoft.com/sql")]);
        var ml = await CourseAsync("Machine Learning Fundamentals", "Understand and build classic machine learning models with Python.",
            69, ai, data, sara, "#0f766e", "#22c55e",
            ["Machine Learning", "Python", "AI"],
            ["Prepare data for training", "Train and evaluate models", "Avoid overfitting"],
            ["Regression", "Classification", "Model evaluation", "Feature engineering"],
            [("ML Basics", "What is learning from data?"), ("Supervised Learning", "Regression and classification"), ("Evaluation", "Metrics and validation")],
            [("scikit-learn", "https://scikit-learn.org"), ("Google ML crash course", "https://developers.google.com/machine-learning/crash-course")]);
        var python = await CourseAsync("Python for Data Analysis", "Clean, analyze and visualize data with pandas and matplotlib.",
            29, ai, data, sara, "#1d4ed8", "#facc15",
            ["Python", "Data", "AI"],
            ["Load and clean data with pandas", "Summarize data", "Plot charts"],
            ["pandas", "NumPy", "Visualization", "Data cleaning"],
            [("Python Refresher", "Syntax, lists and functions"), ("pandas", "DataFrames and grouping"), ("Visualization", "Charts that tell a story")],
            [("pandas docs", "https://pandas.pydata.org/docs/")]);
        var mcu = await CourseAsync("Microcontrollers & Embedded C", "Program microcontrollers in C and talk to sensors and actuators.",
            45, ee, embedded, sara, "#7f1d1d", "#f59e0b",
            ["Embedded", "C", "Electronics"],
            ["Write embedded C", "Use GPIO, timers and interrupts", "Read sensors over I2C"],
            ["GPIO", "Timers", "Interrupts", "Serial buses"],
            [("Embedded C", "Bits, registers and memory"), ("Peripherals", "GPIO, timers and interrupts"), ("Communication", "UART, SPI and I2C")],
            [("Arduino reference", "https://docs.arduino.cc/language-reference/")]);

        // ---------- enrollments, orders and cart ----------
        Enroll(student, angular, webApi, ml);
        Enroll(ahmed, angular, webApi, sql);
        Enroll(mona, angular, ml, python);
        Enroll(youssef, sql, angular);
        Enroll(nour, ml, python, mcu);
        await _db.SaveChangesAsync();
        foreach (var c in new[] { angular, webApi, sql, ml, python, mcu })
            c.Course.NumOfEnrollments = await _db.Set<Enrollment>().CountAsync(e => e.CourseID == c.Course.CourseID);

        var order = new Order
        {
            AppUserId = student.Id, OrderDate = _now.AddDays(-45), RequiredDate = _now.AddDays(-45), ShippedDate = _now.AddDays(-45),
            OrderStatus = OrderStatus.Paid, PaymentStatus = PaymentStatus.SuccessConfirmed, StripeChargeId = "pi_demo_seed",
        };
        _db.Add(order);
        foreach (var c in new[] { angular, webApi, ml })
            _db.Add(new OrderItems { Order = order, CourseId = c.Course.CourseID, Quantity = 1, ListPrice = c.Course.Price, Discount = 0, TotalPrice = c.Course.Price });

        var cart = new Cart { UserId = student.Id };
        _db.Add(cart);
        _db.Add(new CartItems { Cart = cart, CourseId = sql.Course.CourseID, Quantity = 1, Price = sql.Course.Price });

        // ---------- progress (videos watched to the end) ----------
        Watched(student, angular.Videos.Take(3));   // 3 of 6 -> 50%
        Watched(student, webApi.Videos.Take(1));    // 1 of 6 -> 17%
        Watched(ahmed, angular.Videos);             // 100%
        Watched(mona, angular.Videos.Take(2));
        Watched(mona, ml.Videos.Take(4));
        Watched(nour, ml.Videos.Take(6));
        await _db.SaveChangesAsync();
        await SaveCourseProgressAsync();

        // ---------- assignment solutions ----------
        // Section 1 deadline passed, section 2 is open, section 3 later (see CourseAsync).
        await SolutionAsync(student, angular.Assignments[0], "file", _now.AddDays(-12), grade: 85, feedback: "Clean code, nice work! Add more comments next time.");
        await SolutionAsync(student, webApi.Assignments[1], "https://github.com/ali-mahmoud/webapi-hw2", _now.AddDays(-1));
        await SolutionAsync(ahmed, angular.Assignments[0], "https://github.com/ahmed-samir/angular-hw1", _now.AddDays(-5)); // late, not graded
        await SolutionAsync(mona, angular.Assignments[0], "file", _now.AddDays(-14));                                          // on time, not graded
        await SolutionAsync(youssef, angular.Assignments[0], "https://github.com/youssef-t/angular-hw1", _now.AddDays(-13), grade: 70, feedback: "Good, but the form validation is missing.");
        await SolutionAsync(nour, ml.Assignments[0], "file", _now.AddDays(-11), grade: 95, feedback: "Excellent analysis.");
        await SolutionAsync(mona, ml.Assignments[0], "https://colab.research.google.com/demo-notebook", _now.AddDays(-3));     // late

        // ---------- exam results ----------
        // student@: Angular quiz (section 1) taken -> 50%, Angular midterm NOT taken (try "Start Exam"),
        // Web API midterm taken -> 67%. Final exams open later.
        ExamResult(student, angular.Quiz, 50, -20);
        ExamResult(student, webApi.Midterm, 66.67f, -2);
        ExamResult(ahmed, angular.Midterm, 100, -2);
        ExamResult(mona, angular.Midterm, 66.67f, -2);
        ExamResult(youssef, angular.Midterm, 33.33f, -1);
        ExamResult(nour, ml.Midterm, 100, -2);
        ExamResult(mona, ml.Midterm, 66.67f, -2);
        ExamResult(ahmed, angular.Quiz, 100, -25);

        // ---------- feedback (course reviews -> rating, section feedback, instructor -> student) ----------
        Review(student, angular, 5, "Very clear explanations and great examples.", -30);
        Review(ahmed, angular, 4, "Good course, the routing part was the best.", -20);
        Review(mona, angular, 4, "Loved the signals section.", -10);
        Review(youssef, sql, 3, "Useful, but I wanted more practice queries.", -15);
        Review(nour, ml, 5, "The best ML introduction I have taken.", -8);
        Review(mona, ml, 4, "Great content, a bit fast in evaluation.", -6);
        Review(student, webApi, 4, "Practical and well organized.", -4);
        Review(nour, python, 5, "pandas finally makes sense!", -3);
        _db.Add(new Feedback { ProviderUserId = student.Id, CourseCurriculumId = angular.Sections[0].CourseCurriculumID, Content = "The setup video was very helpful.", Rating = 5, FeedbackDate = _now.AddDays(-28) });
        _db.Add(new Feedback { ProviderUserId = inst.Id, TargetStudentUserId = student.Id, Content = "Great progress, Ali! Keep it up in the routing section.", Rating = 5, FeedbackDate = _now.AddDays(-9) });
        _db.Add(new Feedback { ProviderUserId = sara.Id, TargetStudentUserId = student.Id, Content = "Please start the ML assignment soon.", Rating = 3, FeedbackDate = _now.AddDays(-2) });
        await _db.SaveChangesAsync();
        foreach (var c in new[] { angular, webApi, sql, ml, python, mcu })
        {
            var ratings = await _db.Set<Feedback>().Where(f => f.CourseId == c.Course.CourseID && f.Rating != null)
                .Select(f => f.Rating!.Value).ToListAsync();
            c.Course.Rate = ratings.Count == 0 ? null : (int)ratings.Average(); // same rule as the API (legacy: (int) average)
        }

        // ---------- schedules, attendance and events ----------
        Schedule(angular, inst, hall, cs, year, DayOfWeek.Sunday, 10);
        Schedule(webApi, inst, lab, cs, year, DayOfWeek.Monday, 12);
        Schedule(sql, inst, lab, isDept, year, DayOfWeek.Tuesday, 9);
        Schedule(ml, sara, hall, ai, year, DayOfWeek.Wednesday, 11);
        Schedule(python, sara, lab, ai, year, DayOfWeek.Thursday, 13);
        Schedule(mcu, sara, lab, ee, year, DayOfWeek.Monday, 9);
        foreach (var (who, present) in new[] { (student, true), (ahmed, true), (mona, false), (youssef, true) })
            _db.Add(new Attendance { ApplicationUserID = who.Id, CourseCurriculumID = angular.Sections[0].CourseCurriculumID, AttendanceDate = _now.AddDays(-21), IsPresent = present });

        var admin = (await _users.FindByEmailAsync(AdminEmail))!;
        _db.AddRange(
            new Event { Name = "Hackathon 2026", Description = "24 hours to build a web app in teams.", Date = _now.AddDays(10), DepartmentID = cs.DepartmentID, CreatedById = admin.Id },
            new Event { Name = "AI Day", Description = "Talks and demos about machine learning projects.", Date = _now.AddDays(18), DepartmentID = ai.DepartmentID, CreatedById = admin.Id },
            new Event { Name = "Database Workshop", Description = "Hands-on SQL tuning workshop.", Date = _now.AddDays(25), DepartmentID = isDept.DepartmentID, CreatedById = admin.Id },
            new Event { Name = "Robotics Expo", Description = "Students show their embedded projects.", Date = _now.AddDays(32), DepartmentID = ee.DepartmentID, CreatedById = admin.Id });
        await _db.SaveChangesAsync();

        // ---------- community ----------
        await CommunityAsync(student, inst, sara, ahmed, mona, youssef, nour);

        logger.LogInformation("Demo data seeded. Accounts: {Admin}, {Instructor}, {Student} (password {Password}).",
            AdminEmail, InstructorEmail, StudentEmail, Password);
    }

    // ======================= helpers =======================

    private sealed record SeededCourse(Course Course, List<CourseCurriculum> Sections, List<CourseVideo> Videos,
        List<Assignment> Assignments, Exam Quiz, Exam Midterm, Exam Final);

    private async Task<AcademicYear> AcademicYearAsync(string name)
    {
        var year = await _db.Set<AcademicYear>().FirstOrDefaultAsync(y => y.YearName == name);
        if (year is not null) return year;
        year = new AcademicYear { YearName = name };
        _db.Add(year);
        await _db.SaveChangesAsync();
        return year;
    }

    /// <summary>Uses an existing department with the same name (only fills an empty description/cover).</summary>
    private async Task<Department> DepartmentAsync(string name, string description, string from, string to)
    {
        var department = await _db.Set<Department>().FirstOrDefaultAsync(d => d.DepartmentName == name);
        if (department is null)
        {
            department = new Department { DepartmentName = name };
            _db.Add(department);
        }
        if (string.IsNullOrWhiteSpace(department.DepartmentDescription)) department.DepartmentDescription = description;
        if (string.IsNullOrWhiteSpace(department.Cover)) department.Cover = await CoverAsync(name, from, to);
        await _db.SaveChangesAsync();
        return department;
    }

    private async Task<Track> TrackAsync(string name, string description, string from, string to)
    {
        var track = new Track { Name = name, Description = description, Cover = await CoverAsync(name, from, to) };
        _db.Add(track);
        return track;
    }

    private async Task<ApplicationUser> UserAsync(string email, string fullName, string role, int? departmentId = null,
        int? academicYearId = null, decimal? gpa = null, string job = "")
    {
        var user = new ApplicationUser
        {
            UserName = email, Email = email, EmailConfirmed = true, FullName = fullName, UserType = role,
            DepartmentId = departmentId, AcademicYearID = academicYearId, Gpa = gpa, JopDescription = job,
            AvailableCreditHours = role == Roles.Student ? 18 : 0,
        };
        Check(await _users.CreateAsync(user, Password), email);
        Check(await _users.AddToRoleAsync(user, role), email);
        return user;
    }

    private async Task<SeededCourse> CourseAsync(string name, string description, decimal price, Department department, Track track,
        ApplicationUser instructor, string from, string to, string[] keywords, string[] objectives, string[] topics,
        (string Title, string Content)[] sections, (string Title, string Url)[] references)
    {
        var course = new Course
        {
            CourseName = name, Description = description, Credits = 3, Price = price,
            DemoVideoUrl = "https://www.youtube.com/embed/dQw4w9WgXcQ",
            ImgCover = await CoverAsync(name, from, to),
            StartDate = _now.Date.AddDays(-60), EndDate = _now.Date.AddDays(90),
            InstructorId = instructor.Id, DepartmentId = department.DepartmentID, Track = track, NumOfEnrollments = 0,
            LearningObjectives = objectives.Select(o => new LearningObjective { Objective = o }).ToList(),
            TopicsCovered = topics.Select(t => new TopicCovered { Topic = t }).ToList(),
        };
        _db.Add(course);
        _db.AddRange(keywords.Select(k => new KeyWord { Name = k, Course = course }));

        var seeded = new SeededCourse(course, [], [], [], null!, null!, null!);
        // deadlines: section 1 passed, section 2 open, section 3 later
        int[] deadlineDays = [-10, 7, 21];
        for (var i = 0; i < sections.Length; i++)
        {
            var section = new CourseCurriculum { Course = course, Title = sections[i].Title, Content = sections[i].Content, SortOrder = i };
            _db.Add(section);
            seeded.Sections.Add(section);

            for (var v = 1; v <= 2; v++)
            {
                var video = new CourseVideo { Course = course, CourseCurriculum = section, VideoTitle = $"{sections[i].Title} - Part {v}", VideoURL = await VideoAsync() };
                _db.Add(video);
                seeded.Videos.Add(video);
            }

            var reference = references[i % references.Length];
            _db.Add(new CourseResource { CourseCurriculum = section, ResourceTitle = reference.Title, ResourceURL = reference.Url });

            var assignment = new Assignment
            {
                CourseCurriculum = section, Title = $"{sections[i].Title} - Assignment",
                Description = $"Apply what you learned in \"{sections[i].Title}\" and upload your solution (file or link).",
                Content = await PdfAsync("assignments", $"{sections[i].Title} - Assignment", $"Course: {name}. Solve the exercises of this section."),
                DeadLine = _now.Date.AddDays(deadlineDays[i]).AddHours(23).AddMinutes(59),
            };
            _db.Add(assignment);
            seeded.Assignments.Add(assignment);
        }

        // Section 1 quiz (shown after 25% of a video) and two course exams: one open now, one later.
        var quiz = Exam(course, instructor, $"{sections[0].Title} Quiz", _now.AddDays(-30), seeded.Sections[0],
            ($"What is the main topic of \"{sections[0].Title}\"?", [(sections[0].Content, true), ("Something unrelated", false), ("None of the above", false)]),
            ($"Which keywords describe {name}?", [(keywords[0], true), (keywords[^1], true), ("Cooking", false)]));
        var midterm = Exam(course, instructor, "Midterm Exam", _now.AddDays(-3), null,
            ($"Which of these is a topic covered in {name}?", [(topics[0], true), ("Gardening", false), ("Painting", false)]),
            ("Pick ALL the topics covered in this course", [(topics[1], true), (topics[2], true), ("Cooking", false)]),
            ($"How many credit hours is {name}?", [("3", true), ("1", false), ("6", false)]));
        var final = Exam(course, instructor, "Final Exam", _now.Date.AddDays(45).AddHours(10), null,
            ($"Which objective belongs to {name}?", [(objectives[0], true), ("Learn to cook", false)]),
            ("Pick ALL the course topics", [(topics[0], true), (topics[3], true), ("Swimming", false)]));

        await _db.SaveChangesAsync();
        return seeded with { Quiz = quiz, Midterm = midterm, Final = final };
    }

    private Exam Exam(Course course, ApplicationUser instructor, string title, DateTime date, CourseCurriculum? section,
        params (string Text, (string Text, bool Correct)[] Choices)[] questions)
    {
        var exam = new Exam { Course = course, InstructorId = instructor.Id, Title = title, ExamDate = date, CourseCurriculum = section };
        _db.Add(exam);
        foreach (var q in questions)
        {
            var question = new Question { Exam = exam, QuestionText = q.Text };
            _db.Add(question);
            _db.AddRange(q.Choices.Select(c => new QuestionChoice { Question = question, ChoiceText = c.Text, IsCorrect = c.Correct }));
        }
        return exam;
    }

    private void Enroll(ApplicationUser student, params SeededCourse[] courses)
    {
        foreach (var c in courses)
            _db.Add(new Enrollment { StudentId = student.Id, CourseID = c.Course.CourseID });
    }

    private void Watched(ApplicationUser student, IEnumerable<CourseVideo> videos)
    {
        foreach (var v in videos)
            _db.Add(new StudentVideoProgress { StudentId = student.Id, CourseVideoID = v.CourseVideoID, CompletedAt = _now.AddDays(-7) });
    }

    /// <summary>Same rule as the API: watched videos ÷ all section videos of the course.</summary>
    private async Task SaveCourseProgressAsync()
    {
        var enrollments = await _db.Set<Enrollment>().Where(e => e.Student!.Email!.EndsWith("@bfcai.com"))
            .Select(e => new { e.StudentId, e.CourseID }).ToListAsync();
        foreach (var e in enrollments)
        {
            var total = await _db.Set<CourseVideo>().CountAsync(v => v.CourseID == e.CourseID && v.CourseCurriculumID != null);
            var watched = await _db.Set<StudentVideoProgress>().CountAsync(p => p.StudentId == e.StudentId && p.CourseVideo!.CourseID == e.CourseID);
            _db.Add(new StudentCourseProgress
            {
                StudentId = e.StudentId, CourseId = e.CourseID, LastUpdated = _now,
                ProgressPercentage = total == 0 ? 0 : Math.Round(watched * 100m / total, 0),
            });
        }
        await _db.SaveChangesAsync();
    }

    private async Task SolutionAsync(ApplicationUser student, Assignment assignment, string content, DateTime date, int? grade = null, string feedback = "")
    {
        var value = content == "file"
            ? await PdfAsync("submissions", $"Solution - {student.FullName}", $"My solution for {assignment.Title}.")
            : content;
        _db.Add(new AssignmentSubmission
        {
            AssignmentID = assignment.AssignmentID, ApplicationUserID = student.Id, SubmissionDate = date,
            Content = value, Grade = grade, Feedback = feedback,
        });
    }

    private void ExamResult(ApplicationUser student, Exam exam, float score, int days)
        => _db.Add(new ExamSubmission { ExamID = exam.ExamID, StudentId = student.Id, Score = score, SubmissionDate = _now.AddDays(days) });

    private void Review(ApplicationUser student, SeededCourse course, int rating, string content, int days)
        => _db.Add(new Feedback { ProviderUserId = student.Id, CourseId = course.Course.CourseID, Rating = rating, Content = content, FeedbackDate = _now.AddDays(days) });

    private void Schedule(SeededCourse course, ApplicationUser instructor, Room room, Department department, AcademicYear year, DayOfWeek day, int hour)
    {
        var date = _now.Date.AddDays(((int)day - (int)_now.DayOfWeek + 7) % 7).AddHours(hour);
        _db.Add(new ClassSchedule
        {
            CourseId = course.Course.CourseID, InstructorId = instructor.Id, RoomId = room.RoomID, DepartmentId = department.DepartmentID,
            AcadmicYearId = year.AcademicYearID, DayOfWeek = day.ToString(), StartTime = date, EndTime = date.AddHours(2),
        });
    }

    private async Task CommunityAsync(ApplicationUser student, ApplicationUser inst, ApplicationUser sara, ApplicationUser ahmed,
        ApplicationUser mona, ApplicationUser youssef, ApplicationUser nour)
    {
        var angularDevs = new Community { Name = "Angular Developers", Description = "Questions, tips and news about Angular." };
        var aiCommunity = new Community { Name = "AI & Data Science", Description = "Machine learning, data and AI projects." };
        var students = new Community { Name = "BFCAI Students", Description = "Everything about student life at BFCAI." };
        _db.AddRange(angularDevs, aiCommunity, students);

        Post Post(ApplicationUser user, Community community, string content, int hours, string[] keywords, string? attachment = null)
        {
            var post = new Post
            {
                User = user, Community = community, Content = content, CreatedAt = _now.AddHours(-hours), Attachment = attachment,
                KeyWords = keywords.Select(k => new KeyWord { Name = k }).ToList(),
            };
            _db.Add(post);
            return post;
        }
        Comment Comment(Post post, ApplicationUser user, string content, int hours, Comment? parent = null)
        {
            var comment = new Comment { Post = post, User = user, Content = content, CreatedAt = _now.AddHours(-hours), ParentComment = parent };
            _db.Add(comment);
            return comment;
        }
        void React(ApplicationUser user, ReactionType type, Post? post = null, Comment? comment = null)
            => _db.Add(new Reaction { User = user, Type = type.ToString(), Post = post, Comment = comment });

        var p1 = Post(inst, angularDevs, "Signals are now the recommended way to manage state in Angular. Who has tried them in a real project?", 50, ["Angular", "Frontend"],
            await AttachmentAsync("Angular Signals", "#dd0031", "#7c3aed"));
        var p2 = Post(student, angularDevs, "How do I share data between two sibling components? Service or input/output?", 30, ["Angular", "TypeScript"]);
        var p3 = Post(sara, aiCommunity, "New assignment idea: predict house prices with linear regression. Share your notebooks here!", 26, ["Machine Learning", "Python"]);
        var p4 = Post(mona, aiCommunity, "Any good datasets for practicing classification?", 12, ["AI", "Data"]);
        var p5 = Post(ahmed, students, "Hackathon 2026 is coming! Looking for a team (I do backend with ASP.NET).", 8, ["ASP.NET", "Backend"]);
        var p6 = Post(youssef, students, "What is the best way to study for the SQL midterm?", 3, ["SQL", "Database"]);

        var c1 = Comment(p1, student, "Yes! Much simpler than BehaviorSubject for local state.", 48);
        Comment(p1, inst, "Exactly, and computed() makes derived state easy.", 47, c1);
        var c2 = Comment(p2, inst, "Use a small service with a signal for shared state.", 29);
        Comment(p2, student, "Thanks doctor, that worked!", 28, c2);
        Comment(p2, ahmed, "Input/output is fine if they share a parent.", 27);
        var c3 = Comment(p4, nour, "Try the Titanic and Iris datasets on Kaggle.", 11);
        Comment(p4, mona, "Perfect, thank you!", 10, c3);
        Comment(p5, student, "I'm in! I can do the Angular part.", 7);
        Comment(p6, inst, "Practice joins and GROUP BY queries, they are most of the exam.", 2);

        React(student, ReactionType.Like, p1); React(ahmed, ReactionType.Love, p1); React(mona, ReactionType.Wow, p1);
        React(inst, ReactionType.Like, p2); React(youssef, ReactionType.Like, p2);
        React(nour, ReactionType.Love, p3); React(mona, ReactionType.Like, p3); React(student, ReactionType.Wow, p3);
        React(sara, ReactionType.Like, p4);
        React(student, ReactionType.Love, p5); React(youssef, ReactionType.Like, p5);
        React(inst, ReactionType.Sad, p6);
        React(inst, ReactionType.Like, comment: c1); React(student, ReactionType.Love, comment: c2);
        await _db.SaveChangesAsync();
    }

    // ---------- files ----------

    private async Task<string> SaveAsync(string folder, string fileName, byte[] bytes)
    {
        using var stream = new MemoryStream(bytes);
        return await _files.SaveAsync(new FileUpload(stream, fileName, bytes.Length), folder, fileName);
    }

    /// <summary>A gradient SVG cover with the title (stored like the legacy covers: file name only).</summary>
    private Task<string> CoverAsync(string title, string from, string to)
        => SaveAsync("Covers", $"seed-{Guid.NewGuid():N}.svg", Svg(title, from, to));

    private async Task<string> AttachmentAsync(string title, string from, string to)
        => $"uploads/attachments/{await SaveAsync("uploads/attachments", $"seed-{Guid.NewGuid():N}.svg", Svg(title, from, to))}";

    /// <summary>One copy of the sample lesson per video, so deleting a video never breaks another.</summary>
    private async Task<string> VideoAsync()
    {
        if (_video is null)
        {
            await using var resource = typeof(DemoDataSeeder).Assembly.GetManifestResourceStream("BFCAI.Seed.lesson.webm")!;
            using var copy = new MemoryStream();
            await resource.CopyToAsync(copy);
            _video = copy.ToArray();
        }
        return $"videos/{await SaveAsync("videos", $"seed-{Guid.NewGuid():N}.webm", _video)}";
    }

    private async Task<string> PdfAsync(string folder, string title, string text)
        => $"/{folder}/{await SaveAsync(folder, $"{Guid.NewGuid()}_{Slug(title)}.pdf", Pdf(title, text))}";

    private static byte[] Svg(string title, string from, string to) => Encoding.UTF8.GetBytes($"""
        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{from}"/><stop offset="1" stop-color="{to}"/></linearGradient></defs>
          <rect width="800" height="450" fill="url(#g)"/>
          <circle cx="690" cy="80" r="140" fill="#ffffff" opacity="0.08"/>
          <circle cx="90" cy="420" r="120" fill="#ffffff" opacity="0.08"/>
          <text x="400" y="235" text-anchor="middle" font-family="Poppins, Segoe UI, Arial, sans-serif" font-size="44" font-weight="600" fill="#ffffff">{WebUtility.HtmlEncode(title)}</text>
          <text x="400" y="290" text-anchor="middle" font-family="Poppins, Segoe UI, Arial, sans-serif" font-size="22" fill="#ffffff" opacity="0.85">BFCAI</text>
        </svg>
        """);

    /// <summary>A minimal one-page PDF with a title and a line of text.</summary>
    private static byte[] Pdf(string title, string text)
    {
        static string Esc(string s) => s.Replace("\\", "\\\\").Replace("(", "\\(").Replace(")", "\\)");
        var stream = $"BT /F1 22 Tf 60 760 Td ({Esc(title)}) Tj ET\nBT /F1 13 Tf 60 720 Td ({Esc(text)}) Tj ET";
        string[] objects =
        [
            "<< /Type /Catalog /Pages 2 0 R >>",
            "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
            $"<< /Length {stream.Length} >>\nstream\n{stream}\nendstream",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        ];
        var pdf = new StringBuilder("%PDF-1.4\n");
        var offsets = new List<int>();
        for (var i = 0; i < objects.Length; i++)
        {
            offsets.Add(pdf.Length);
            pdf.Append($"{i + 1} 0 obj\n{objects[i]}\nendobj\n");
        }
        var xref = pdf.Length;
        pdf.Append($"xref\n0 {objects.Length + 1}\n0000000000 65535 f \n");
        foreach (var o in offsets) pdf.Append($"{o:D10} 00000 n \n");
        pdf.Append($"trailer\n<< /Size {objects.Length + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF");
        return Encoding.ASCII.GetBytes(pdf.ToString());
    }

    private static string Slug(string s) => string.Concat(s.Where(char.IsLetterOrDigit).Take(40));

    private static void Check(IdentityResult result, string email)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Seeding {email} failed: {string.Join(", ", result.Errors.Select(e => e.Description))}");
    }
}
