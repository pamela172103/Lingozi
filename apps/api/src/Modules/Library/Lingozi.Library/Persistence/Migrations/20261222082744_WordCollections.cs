using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lingozi.Library.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class WordCollections : Migration
    {
        private static readonly string[] OwnerKey = ["Id", "UserId"];
        private static readonly string[] CollectionOwnerKey = ["CollectionId", "UserId"];
        private static readonly string[] ItemOwnerKey = ["ItemId", "UserId"];
        private static readonly string[] OwnerNameKey = ["UserId", "NormalizedName"];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Collections",
                schema: "library",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    NormalizedName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false, collation: "Latin1_General_100_BIN2"),
                    Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2(3)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2(3)", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Collections", x => x.Id);
                    table.UniqueConstraint("AK_Collections_Id_UserId", x => new { x.Id, x.UserId });
                });

            // Accounts owns the Users model and migrates before Library.
            migrationBuilder.AddForeignKey(
                name: "FK_Collections_Users_UserId",
                schema: "library",
                table: "Collections",
                column: "UserId",
                principalSchema: "accounts",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.CreateTable(
                name: "CollectionItems",
                schema: "library",
                columns: table => new
                {
                    CollectionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ItemId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AddedAt = table.Column<DateTime>(type: "datetime2(3)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CollectionItems", x => new { x.CollectionId, x.ItemId });
                    table.ForeignKey(
                        name: "FK_CollectionItems_Collections_CollectionId_UserId",
                        columns: x => new { x.CollectionId, x.UserId },
                        principalSchema: "library",
                        principalTable: "Collections",
                        principalColumns: OwnerKey,
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CollectionItems_KnowledgeItems_ItemId_UserId",
                        columns: x => new { x.ItemId, x.UserId },
                        principalSchema: "library",
                        principalTable: "KnowledgeItems",
                        principalColumns: OwnerKey,
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CollectionItems_CollectionId_UserId",
                schema: "library",
                table: "CollectionItems",
                columns: CollectionOwnerKey);

            migrationBuilder.CreateIndex(
                name: "IX_CollectionItems_ItemId",
                schema: "library",
                table: "CollectionItems",
                column: "ItemId");

            migrationBuilder.CreateIndex(
                name: "IX_CollectionItems_ItemId_UserId",
                schema: "library",
                table: "CollectionItems",
                columns: ItemOwnerKey);

            migrationBuilder.CreateIndex(
                name: "IX_Collections_UserId_NormalizedName",
                schema: "library",
                table: "Collections",
                columns: OwnerNameKey,
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CollectionItems",
                schema: "library");

            migrationBuilder.DropTable(
                name: "Collections",
                schema: "library");
        }
    }
}
