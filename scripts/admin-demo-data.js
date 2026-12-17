window.ADMIN_DEMO_DATA = {
    roles: {
        "1": {
            name: "student",
            perms: {
                view_reviews: true,
                edit_user_roles: false,
                manage_users: false,
                ban_user: false,
                unban_user: false,
                view_all_users: false
            }
        },
        "2": {
            name: "teacher",
            perms: {
                view_reviews: true,
                edit_user_roles: false,
                manage_users: false,
                ban_user: false,
                unban_user: false,
                view_all_users: false
            }
        },
        "3": {
            name: "admin",
            perms: {
                view_reviews: true,
                edit_user_roles: true,
                manage_users: true,
                ban_user: true,
                unban_user: true,
                view_all_users: true
            }
        }
    },
    statuses: {
        "1": "active",
        "2": "suspended",
        "3": "disabled"
    },
    users: [
        {
            id: 101,
            username: "alex.student",
            email: "alex@example.test",
            role: 1,
            role_name: "student",
            account_status: 1,
            status_name: "active"
        },
        {
            id: 102,
            username: "sam.teacher",
            email: "sam@example.test",
            role: 2,
            role_name: "teacher",
            account_status: 2,
            status_name: "suspended"
        },
        {
            id: 103,
            username: "jamie.user",
            email: "jamie@example.test",
            role: 1,
            role_name: "student",
            account_status: 3,
            status_name: "disabled"
        },
        {
            id: 104,
            username: "demo.admin",
            email: "admin@example.test",
            role: 3,
            role_name: "admin",
            account_status: 1,
            status_name: "active"
        }
    ],
    logs: [
        {
            id: 901,
            username: "alex.student",
            event_id: 1,
            event: "Authentication",
            specific_event: "Login successful",
            date: "2026-12-17",
            time: "11:30:12"
        },
        {
            id: 902,
            username: "sam.teacher",
            event_id: 2,
            event: "Account",
            specific_event: "Account updated",
            date: "2026-12-17",
            time: "10:15:44"
        },
        {
            id: 903,
            username: "jamie.user",
            event_id: 4,
            event: "Security",
            specific_event: "Account banned",
            date: "2026-12-16",
            time: "16:42:09"
        },
        {
            id: 904,
            username: "demo.admin",
            event_id: 3,
            event: "Session",
            specific_event: "Session started",
            date: "2026-12-16",
            time: "09:05:31"
        }
    ]
};
