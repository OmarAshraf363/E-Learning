using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BFCAI.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentVideoProgress : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "StudentVideoProgresses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    CourseVideoID = table.Column<int>(type: "int", nullable: false),
                    CompletedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentVideoProgresses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentVideoProgresses_AspNetUsers_StudentId",
                        column: x => x.StudentId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StudentVideoProgresses_CourseVideos_CourseVideoID",
                        column: x => x.CourseVideoID,
                        principalTable: "CourseVideos",
                        principalColumn: "CourseVideoID",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StudentVideoProgresses_CourseVideoID",
                table: "StudentVideoProgresses",
                column: "CourseVideoID");

            migrationBuilder.CreateIndex(
                name: "IX_StudentVideoProgresses_StudentId_CourseVideoID",
                table: "StudentVideoProgresses",
                columns: new[] { "StudentId", "CourseVideoID" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StudentVideoProgresses");
        }
    }
}
