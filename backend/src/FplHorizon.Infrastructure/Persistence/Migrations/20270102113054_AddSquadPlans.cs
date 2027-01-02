using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FplHorizon.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSquadPlans : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "squad_plans",
                columns: table => new
                {
                    ManagerId = table.Column<int>(type: "integer", nullable: false),
                    Horizon = table.Column<int>(type: "integer", nullable: false),
                    PayloadJson = table.Column<string>(type: "jsonb", nullable: false),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_squad_plans", x => new { x.ManagerId, x.Horizon });
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "squad_plans");
        }
    }
}
