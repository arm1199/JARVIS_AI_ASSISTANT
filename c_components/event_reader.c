#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sqlite3.h>

void print_usage(const char *prog) {
    fprintf(stderr, "Usage: %s <user_id>\n", prog);
}

int main(int argc, char *argv[]) {
    if (argc != 2) {
        print_usage(argv[0]);
        return 1;
    }

    int user_id = atoi(argv[1]);
    if (user_id <= 0) {
        fprintf(stderr, "Invalid user ID.\n");
        return 1;
    }

    sqlite3 *db;
    int rc = sqlite3_open("db.sqlite3", &db);
    if (rc) {
        fprintf(stderr, "Cannot open database: %s\n", sqlite3_errmsg(db));
        sqlite3_close(db);
        return 1;
    }

    const char *sql = "SELECT id, title, event_date FROM jarwis_app_calendarevent WHERE user_id = ? ORDER BY event_date;";
    sqlite3_stmt *stmt;
    rc = sqlite3_prepare_v2(db, sql, -1, &stmt, 0);
    if (rc != SQLITE_OK) {
        fprintf(stderr, "SQL prepare failed: %s\n", sqlite3_errmsg(db));
        sqlite3_close(db);
        return 1;
    }

    sqlite3_bind_int(stmt, 1, user_id);

    printf("[\n");
    int first = 1;
    while (sqlite3_step(stmt) == SQLITE_ROW) {
        int id = sqlite3_column_int(stmt, 0);
        const unsigned char *title = sqlite3_column_text(stmt, 1);
        const unsigned char *event_date = sqlite3_column_text(stmt, 2);

        if (!first) printf(",\n");
        printf("  {\"id\": %d, \"title\": \"%s\", \"event_date\": \"%s\"}", id, title, event_date);
        first = 0;
    }
    printf("\n]\n");

    sqlite3_finalize(stmt);
    sqlite3_close(db);
    return 0;
}