"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useAuth } from "@/src/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { Select, ConfigProvider, Button, App } from "antd";
import {
  UserAddOutlined,
  SearchOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import {
  getManagedUsers,
  getUserDetailBySutId,
  updateUserStatus,
  getUserCreatedDate,
  updateManagedUser,
  deleteManagedUser,
} from "@/src/services/http/adminusers";
// นำเข้าจาก master service ตามที่คุณมี
import { getPrefixes, getMajors } from "@/src/services/http/masterservice"; 
import type {
  ManagedUserEntry as BaseManagedUserEntry,
  UserFilters,
  AdminUserDetailResponse,
} from "@/src/interfaces/adminusers";
import type { Prefix } from "@/src/interfaces/prefix";
import { User } from "lucide-react";

// --- Types ---
export interface ManagedUserEntry extends BaseManagedUserEntry {
  id: string;
}
type UserData = ManagedUserEntry & {
  id: string;
  is_active: boolean;
  createdAt: string;
};

const mockRoles = ["Admin", "Advisor", "Student"];

export default function ManageUsersPage() {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#F26522" } }}>
      <App>
        <ManageUsersContent />
      </App>
    </ConfigProvider>
  );
}

function ManageUsersContent() {
  const { message: messageApi, modal: modalApi } = App.useApp();
  const { isAuthenticated, isLoading, user } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<UserFilters>({
    role: "",
    status: "",
    major: "",
  });
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<AdminUserDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // เก็บข้อมูลตัวเลือกจาก Master Service
  const [majorOptions, setMajorOptions] = useState<any[]>([]);
  const [prefixOptions, setPrefixOptions] = useState<Prefix[]>([]);

  const handleFilterChange = (name: keyof UserFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const handleSaveChanges = async (formData: AdminUserDetailResponse) => {
    try {
      await updateManagedUser(formData.sutId, {
        prefix: formData.prefix,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        email: formData.email,
        major: formData.majorName, 
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.sutId === formData.sutId
            ? {
                ...u,
                fullName: `${formData.prefix}${formData.firstName} ${formData.lastName}`,
                email: formData.email,
                majorName: formData.majorName,
              }
            : u
        )
      );

      messageApi.success("บันทึกข้อมูลสำเร็จ");
      setIsEditing(false);
      setEditingUserId(null);
    } catch (e: any) {
      messageApi.error(e.message || "บันทึกข้อมูลล้มเหลว");
    }
  };

  const handleDeleteUser = useCallback(
    async (sutId: string, fullName: string) => {
      modalApi.confirm({
        title: "ยืนยันการลบผู้ใช้งาน",
        content: `คุณแน่ใจหรือไม่ที่จะลบผู้ใช้งาน: ${fullName} (${sutId})?`,
        okText: "ลบ",
        okType: "danger",
        cancelText: "ยกเลิก",
        centered: true,
        onOk: async () => {
          try {
            await deleteManagedUser(sutId);
            setUsers((prev) => prev.filter((u) => u.sutId !== sutId));
            messageApi.success("ลบผู้ใช้งานเรียบร้อยแล้ว");
            setEditingUserId(null);
          } catch (e: any) {
            messageApi.error(`การลบล้มเหลว: ${e.message}`);
          }
        },
      });
    },
    [modalApi, messageApi]
  );

  const handleStatusToggle = useCallback(
    async (sutId: string, newActiveState: boolean) => {
      const userToToggle = users.find((u) => u.sutId === sutId);
      const oldActiveState = userToToggle?.active;
      if (oldActiveState === undefined) return;

      setUsers((prevUsers) =>
        prevUsers.map((u) =>
          u.sutId === sutId ? { ...u, active: newActiveState, is_active: newActiveState } : u
        )
      );

      try {
        await updateUserStatus(sutId, newActiveState);
        messageApi.success(`เปลี่ยนสถานะเป็น${newActiveState ? "ใช้งาน" : "ปิด"}สำเร็จ`);
      } catch (e: any) {
        setUsers((prevUsers) =>
          prevUsers.map((u) =>
            u.sutId === sutId ? { ...u, active: oldActiveState, is_active: oldActiveState } : u
          )
        );
        messageApi.error(`ล้มเหลว: ${e.message}`);
      }
    },
    [users, messageApi]
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push("/login");
  }, [isLoading, isAuthenticated, router]);

  // โหลดข้อมูล Master Data (Prefix, Majors)
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    
    const loadMasterData = async () => {
      try {
        const [prefixes, majors] = await Promise.all([
          getPrefixes(),
          getMajors()
        ]);
        setPrefixOptions(prefixes);
        setMajorOptions(majors);
      } catch (err) {
        console.error("Failed to load master data:", err);
      }
    };

    loadMasterData();
  }, [isLoading, isAuthenticated]);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const fetchList = async () => {
      setLoading(true);
      try {
        const response = await getManagedUsers(filters);
        const usersData = await Promise.all(
          response.users.map(async (u) => {
            try {
              const res = await getUserCreatedDate(u.sutId);
              return { ...u, id: u.sutId, is_active: u.active, createdAt: res.created_at };
            } catch {
              return { ...u, id: u.sutId, is_active: u.active, createdAt: "" };
            }
          })
        );
        setUsers(usersData as UserData[]);
      } catch (err: any) {
        messageApi.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchList();
  }, [filters, isLoading, isAuthenticated, messageApi]);

  useEffect(() => {
    if (!editingUserId) {
      setDetailData(null);
      setIsEditing(false);
      return;
    }
    const fetchDetail = async () => {
      setLoadingDetail(true);
      try {
        const d = await getUserDetailBySutId(editingUserId);
        setDetailData(d);
      } catch (err: any) {
        setEditingUserId(null);
        messageApi.error(err.message);
      } finally {
        setLoadingDetail(false);
      }
    };
    fetchDetail();
  }, [editingUserId, messageApi]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) =>
      !q || [u.fullName, u.sutId, u.email].some((f) => f?.toLowerCase().includes(q))
    );
  }, [users, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

  const UserDetailModal = () => {
    if (!editingUserId || !detailData) return null;
    const [formData, setFormData] = useState<AdminUserDetailResponse>(detailData);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4">
        <div className="w-full max-w-2xl rounded-2xl bg-white p-7 shadow-xl animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <h2 className="text-base font-medium text-slate-800">
              {isEditing ? "แก้ไขข้อมูลผู้ใช้งาน" : "รายละเอียดผู้ใช้"}
            </h2>
            <button onClick={() => setEditingUserId(null)} className="text-slate-400 hover:text-slate-600 text-2xl">&times;</button>
          </div>

          {loadingDetail ? (
            <div className="py-10 text-center">กำลังโหลด...</div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); handleSaveChanges(formData); }}>
              <div className="space-y-6">
                <div className="flex items-center gap-4 px-2">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200">
                    {detailData.profile_image ? (
                      <img src={detailData.profile_image} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User size={28} className="text-slate-300" />
                    )}
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-slate-900">{detailData.fullName || "User"}</div>
                    <div className="text-sm text-slate-500">{formData.sutId} | {formData.role}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">คำนำหน้าชื่อ</label>
                    {isEditing ? (
                      <Select
                        className="w-full h-[38px]"
                        value={formData.prefix}
                        onChange={(val) => setFormData({ ...formData, prefix: val })}
                        options={prefixOptions.map(p => ({ value: p.prefix, label: p.prefix }))}
                        placeholder="เลือกคำนำหน้า"
                      />
                    ) : (
                      <div className="w-full rounded-lg bg-slate-50 p-2 text-sm border text-slate-600 border-slate-200">
                        {formData.prefix || "-"}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">อีเมล</label>
                    <input
                      type="email"
                      value={formData.email || ""}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={!isEditing}
                      className="w-full rounded-lg border border-slate-200 p-2 text-sm outline-none disabled:bg-slate-50 focus:border-[#F26522]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">ชื่อจริง</label>
                    <input
                      type="text"
                      value={formData.firstName || ""}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      disabled={!isEditing}
                      className="w-full rounded-lg border border-slate-200 p-2 text-sm outline-none disabled:bg-slate-50 focus:border-[#F26522]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">นามสกุล</label>
                    <input
                      type="text"
                      value={formData.lastName || ""}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      disabled={!isEditing}
                      className="w-full rounded-lg border border-slate-200 p-2 text-sm outline-none disabled:bg-slate-50 focus:border-[#F26522]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">เบอร์โทรศัพท์</label>
                    <input
                      type="text"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      disabled={!isEditing}
                      className="w-full rounded-lg border border-slate-200 p-2 text-sm outline-none disabled:bg-slate-50 focus:border-[#F26522]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase">สาขาวิชา</label>
                    {isEditing ? (
                      <Select
                        className="w-full h-[38px]"
                        value={formData.majorName}
                        onChange={(val) => setFormData({ ...formData, majorName: val })}
                        options={majorOptions.map(m => ({ value: m.major, label: m.major }))}
                        placeholder="เลือกสาขาวิชา"
                      />
                    ) : (
                      <div className="w-full rounded-lg bg-slate-50 p-2 text-sm border text-slate-600 border-slate-200">
                        {formData.majorName || "-"}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-between items-center pt-5 border-t">
                {!isEditing && (
                  <button type="button" onClick={() => handleDeleteUser(detailData.sutId, detailData.fullName)} className="text-xs font-medium text-red-400 hover:text-red-600 flex items-center gap-1">
                    <DeleteOutlined /> ลบบัญชีผู้ใช้
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  {isEditing ? (
                    <>
                      <button type="button" onClick={() => { setIsEditing(false); setFormData(detailData); }} className="px-4 py-2 text-xs text-slate-400">ยกเลิก</button>
                      <button type="submit" className="px-5 py-2 rounded-lg bg-[#F26522] text-xs text-white">บันทึกการเปลี่ยนแปลง</button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setIsEditing(true)} className="px-5 py-2 rounded-lg bg-[#F26522] text-xs text-white">แก้ไขข้อมูล</button>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  };

  if (isLoading) return <div className="p-8">กำลังตรวจสอบสิทธิ์...</div>;
  if (user?.role !== "Admin") return <div className="p-8 text-red-500">คุณไม่มีสิทธิ์เข้าถึงหน้านี้</div>;

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <Button type="primary" icon={<UserAddOutlined />} onClick={() => router.push("/admin/register")} className="h-10 px-6 rounded-xl bg-[#F26522]">
          ลงทะเบียนผู้ใช้งานใหม่
        </Button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative w-full sm:w-64 flex-shrink-0">
          <span className="absolute inset-y-0 left-3 flex items-center text-gray-400"><SearchOutlined /></span>
          <input
            type="text"
            placeholder="ค้นหา (ชื่อ, ID, Email)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 w-full rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#F26522] outline-none"
          />
        </div>
        <Select value={filters.role} className="w-full sm:w-36" placeholder="ทุก Role" onChange={(v) => handleFilterChange("role", v)} options={[{ value: "", label: "ทุก Role" }, ...mockRoles.map((r) => ({ value: r, label: r }))]} />
        <Select value={filters.status} className="w-full sm:w-36" placeholder="ทุกสถานะ" onChange={(v) => handleFilterChange("status", v)} options={[{ value: "", label: "ทุกสถานะ" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
        <Select value={filters.major} className="w-full sm:w-48" placeholder="ทุกสาขาวิชา" onChange={(v) => handleFilterChange("major", v)} options={[{ value: "", label: "ทุกสาขาวิชา" }, ...majorOptions.map((m) => ({ value: m.major, label: m.major }))]} />
        <div className="text-sm font-medium text-gray-600 ml-auto">แสดง {filtered.length} ผู้ใช้</div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">ชื่อ – ID / Email</th>
              <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-500">Role</th>
              <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-500">สถานะ</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">วันที่สร้างบัญชี</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-12 text-center text-gray-500">กำลังโหลด...</td></tr>
            ) : pageData.length === 0 ? (
              <tr><td colSpan={5} className="py-12 text-center text-gray-500">ไม่พบข้อมูล</td></tr>
            ) : (
              pageData.map((u) => (
                <tr key={u.sutId} className="border-t border-slate-100 hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.fullName} src={u.profile_image} />
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900">{u.fullName}</span>
                        <span className="text-xs text-slate-500">{u.sutId}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center"><RoleBadge role={u.role} /></td>
                  <td className="px-4 py-3 text-center">
                    <StatusToggle userId={u.sutId} isActive={u.active} onToggle={handleStatusToggle} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.createdAt ? formatDate(u.createdAt) : "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingUserId(u.sutId)} className="text-xs rounded-lg border px-3 py-1.5 text-blue-600 border-blue-600 hover:bg-blue-50">จัดการ</button>
                      <button onClick={() => handleDeleteUser(u.sutId, u.fullName)} className="text-xs rounded-lg border px-3 py-1.5 text-red-600 border-red-600 hover:bg-red-50">ลบ</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="text-sm text-gray-700">หน้า {page} จาก {totalPages}</div>
        <div className="flex gap-2">
          <Button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>ก่อนหน้า</Button>
          <Button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>ถัดไป</Button>
        </div>
      </div>

      <UserDetailModal />
    </div>
  );
}

// --- Internal Helper Components ---

function Avatar({ name, src }: { name: string; src?: string }) {
  const [imgError, setImgError] = useState(false);
  return (
    <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 overflow-hidden">
      {src && !imgError ? (
        <img src={src} alt={name} className="h-full w-full object-cover" onError={() => setImgError(true)} />
      ) : (
        <User size={20} className="text-slate-300" />
      )}
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const colors: any = {
    Admin: "bg-red-100 text-red-800",
    Advisor: "bg-blue-100 text-blue-800",
    Student: "bg-green-100 text-green-800",
  };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[role] || "bg-gray-100"}`}>{role}</span>;
}

function StatusToggle({ userId, isActive, onToggle }: { userId: string; isActive: boolean; onToggle: (id: string, s: boolean) => void }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" checked={isActive} onChange={() => onToggle(userId, !isActive)} className="sr-only peer" />
      <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:bg-[#F26522] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full"></div>
      <span className="ml-3 text-[11px] font-medium text-gray-900">{isActive ? "ใช้งาน" : "ปิด"}</span>
    </label>
  );
}

function formatDate(dateString: string) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}