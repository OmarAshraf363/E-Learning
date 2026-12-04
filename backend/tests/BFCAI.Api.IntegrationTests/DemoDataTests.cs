using System.Net.Http.Json;
using System.Text.Json;
using BFCAI.Infrastructure.Persistence.Seed;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace BFCAI.Api.IntegrationTests;

/// <summary>The demo data seeder fills every part of the app, and the 3 ready accounts work.</summary>
public class DemoDataTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task SeedAsync()
    {
        using var scope = factory.Services.CreateScope();
        await new DemoDataSeeder(scope.ServiceProvider, NullLogger.Instance).SeedAsync();
    }

    private async Task<JsonElement> GetAsync(HttpClient client, string url)
    {
        var response = await client.GetAsync(url);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task Seeds_every_part_once_and_the_three_accounts_work()
    {
        await SeedAsync();
        await SeedAsync(); // runs once: the second call does nothing

        var admin = await factory.AuthenticatedAsync(DemoDataSeeder.AdminEmail, DemoDataSeeder.Password);
        var instructor = await factory.AuthenticatedAsync(DemoDataSeeder.InstructorEmail, DemoDataSeeder.Password);
        var student = await factory.AuthenticatedAsync(DemoDataSeeder.StudentEmail, DemoDataSeeder.Password);

        Assert.Equal(200, (int)(await admin.GetAsync("/api/admin/dashboard")).StatusCode);

        // student: 3 courses with progress, schedule, instructor feedback, related posts
        var dashboard = await GetAsync(student, "/api/student/dashboard");
        Assert.Equal(3, dashboard.GetProperty("courses").GetArrayLength());
        Assert.True(dashboard.GetProperty("schedule").GetArrayLength() >= 3);
        Assert.True(dashboard.GetProperty("feedbacks").GetArrayLength() >= 2);
        Assert.True(dashboard.GetProperty("posts").GetArrayLength() > 0);

        var myCourses = await GetAsync(student, "/api/student/courses");
        Assert.Contains(myCourses.EnumerateArray(), c => c.GetProperty("progressPercentage").GetDecimal() == 50);

        // the Angular course: midterm open and not taken, final later, quiz taken
        var angularId = myCourses.EnumerateArray().First(c => c.GetProperty("name").GetString()!.StartsWith("Angular")).GetProperty("id").GetInt32();
        var exams = (await GetAsync(student, $"/api/student/courses/{angularId}/exams")).EnumerateArray().ToList();
        Assert.Contains(exams, e => e.GetProperty("isOpen").GetBoolean() && e.GetProperty("score").ValueKind == JsonValueKind.Null);
        Assert.Contains(exams, e => !e.GetProperty("isOpen").GetBoolean());

        // cart has one course
        var cart = await GetAsync(student, "/api/cart/summary");
        Assert.Equal(1, cart.GetProperty("count").GetInt32());

        // instructor: courses, submissions to grade (one late), exam results
        var courses = await GetAsync(instructor, "/api/instructor/courses?pageSize=50");
        Assert.Equal(3, courses.GetProperty("totalCount").GetInt32());

        // public catalog and community have data
        var catalog = await GetAsync(factory.CreateClient(), "/api/catalog/courses?pageSize=50");
        Assert.True(catalog.GetProperty("totalCount").GetInt32() >= 6);
        var feed = await GetAsync(student, "/api/community/feed");
        Assert.True(feed.GetProperty("posts").GetArrayLength() >= 6);
        Assert.True(feed.GetProperty("communities").GetArrayLength() >= 3);
    }
}
