import { prisma } from "@/lib/core/prisma";
import { planPageSync } from "@/lib/policy/page-sync";

export type PagePermissionItem = {
  pageResourceId: string;
  pageKey: string;
  pageName: string;
  groupName: string;
  allowedRoleIds: string[];
  allowedRoleNames: string[];
};

/**
 * ทำให้ตาราง `PageResource` ตรงกับ `MENU_ITEMS`
 *
 * - pageKey ที่ยังไม่มีแถว → สร้าง + ผูก default role ให้ (ติดตั้งใหม่/เมนูใหม่)
 * - pageKey ที่มีแถวแล้ว → sync แค่ชื่อ/กลุ่ม **ไม่แตะ role** (เคารพการถอดสิทธิ์)
 *
 * idempotent: เรียกซ้ำได้ ไม่เกิดแถวซ้ำ ไม่ grant role ที่ถูกถอดกลับมา
 */
export async function ensurePageResources(): Promise<void> {
  const [roles, existing] = await Promise.all([
    prisma.role.findMany({ select: { role_id: true, role_name: true } }),
    prisma.pageResource.findMany({
      select: { page_key: true, page_name: true, group_name: true },
    }),
  ]);

  const roleIdByName = new Map(
    roles.map((role) => [role.role_name.toUpperCase(), role.role_id]),
  );

  const plan = planPageSync(
    existing.map((row) => ({
      pageKey: row.page_key,
      pageName: row.page_name,
      groupName: row.group_name,
    })),
  );

  for (const page of plan.toCreate) {
    const resource = await prisma.pageResource.create({
      data: {
        page_key: page.pageKey,
        page_name: page.pageName,
        group_name: page.groupName,
      },
      select: { page_resource_id: true },
    });

    const roleIds = [
      ...new Set(
        page.defaultRoleNames
          .map((roleName) => roleIdByName.get(roleName.toUpperCase()))
          .filter((roleId): roleId is string => Boolean(roleId)),
      ),
    ];
    if (roleIds.length > 0) {
      await prisma.pageRolePermission.createMany({
        data: roleIds.map((roleId) => ({
          page_resource_id: resource.page_resource_id,
          role_id: roleId,
        })),
        skipDuplicates: true,
      });
    }
  }

  for (const page of plan.toUpdateMeta) {
    await prisma.pageResource.update({
      where: { page_key: page.pageKey },
      data: { page_name: page.pageName, group_name: page.groupName },
    });
  }
}

export async function getPagePermissions(): Promise<PagePermissionItem[]> {
  const resources = await prisma.pageResource.findMany({
    where: { is_active: true },
    include: {
      rolePermissions: {
        include: { role: { select: { role_id: true, role_name: true } } },
      },
    },
    orderBy: [{ group_name: "asc" }, { page_name: "asc" }],
  });

  return resources.map((r) => ({
    pageResourceId: r.page_resource_id,
    pageKey: r.page_key,
    pageName: r.page_name,
    groupName: r.group_name,
    allowedRoleIds: r.rolePermissions.map((rp) => rp.role.role_id),
    allowedRoleNames: r.rolePermissions.map((rp) => rp.role.role_name),
  }));
}

export async function updatePagePermission(
  pageResourceId: string,
  roleIds: string[],
) {
  await prisma.pageRolePermission.deleteMany({
    where: { page_resource_id: pageResourceId },
  });

  if (roleIds.length > 0) {
    await prisma.pageRolePermission.createMany({
      data: roleIds.map((roleId) => ({
        page_resource_id: pageResourceId,
        role_id: roleId,
      })),
    });
  }
}
