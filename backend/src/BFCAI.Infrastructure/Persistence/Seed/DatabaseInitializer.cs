using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace BFCAI.Infrastructure.Persistence.Seed;

/// <summary>
/// Runs on startup when enabled in settings ("Database" section, on in Development):
///  1. MigrateOnStartup: creates / updates the database. A database created by the legacy MVC app is
///     attached first (its schema = our "Baseline" migration, so only the newer migrations run).
///  2. SeedDemoData: fills every part of the app with demo data once (see <see cref="DemoDataSeeder"/>).
/// </summary>
public static class DatabaseInitializer
{
    public const string BaselineMigration = "20261120193736_Baseline";

    public static async Task InitializeAsync(IServiceProvider services, IConfiguration configuration)
    {
        var migrate = configuration.GetValue("Database:MigrateOnStartup", false);
        var seed = configuration.GetValue("Database:SeedDemoData", false);
        if (!migrate && !seed) return;

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(DatabaseInitializer));

        if (migrate)
        {
            if (await db.Database.CanConnectAsync() && await AttachLegacyDatabaseAsync(db))
                logger.LogInformation("Existing MVC database found: marked the Baseline migration as applied.");
            await db.Database.MigrateAsync();
            logger.LogInformation("Database is up to date.");
        }

        if (seed)
            await new DemoDataSeeder(scope.ServiceProvider, logger).SeedAsync();
    }

    /// <summary>Same as docs/database/attach-existing-database.sql, but only when the MVC tables exist.</summary>
    private static async Task<bool> AttachLegacyDatabaseAsync(AppDbContext db)
    {
        var rows = await db.Database.ExecuteSqlRawAsync($"""
            IF OBJECT_ID(N'[AspNetUsers]') IS NOT NULL
               AND OBJECT_ID(N'[__EFMigrationsHistory]') IS NOT NULL
               AND NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'{BaselineMigration}')
                INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'{BaselineMigration}', N'10.0.15');
            """);
        return rows > 0;
    }
}
