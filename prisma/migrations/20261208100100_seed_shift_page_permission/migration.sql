-- ลงทะเบียนหน้า /dashboard/hr/shifts ในระบบสิทธิ์ระดับหน้า
-- (proxy ใช้ PageResource/PageRolePermission แบบ default-deny — ไม่มีแถว = เข้าไม่ได้)
INSERT INTO "PageResource" ("page_resource_id", "page_key", "page_name", "group_name", "is_active", "created_at", "updated_at")
VALUES (gen_random_uuid(), 'manage_shifts', 'จัดการกะ', 'จัดการระบบ', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("page_key") DO NOTHING;

-- ให้ role HR เข้าได้ตามค่า default ของ MENU_ITEMS (SUPER_ADMIN bypass อยู่แล้ว)
INSERT INTO "PageRolePermission" ("page_role_permission_id", "page_resource_id", "role_id")
SELECT gen_random_uuid(), pr."page_resource_id", r."role_id"
FROM "PageResource" pr
JOIN "Role" r ON upper(r."role_name") = 'HR'
WHERE pr."page_key" = 'manage_shifts'
ON CONFLICT ("page_resource_id", "role_id") DO NOTHING;
