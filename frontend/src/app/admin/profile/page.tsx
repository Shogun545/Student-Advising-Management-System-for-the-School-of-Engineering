"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { uploadToCloudinary } from "@/src/services/http/cloudinary";
import { useAuth } from "@/src/contexts/AuthContext";
import Image from "next/image";
import { App, Select } from "antd"; // 1. นำเข้า App แทน message
import { getPrefixes } from "@/src/services/http/masterservice";
import {
  Mail,
  Phone,
  Building2,
  Calendar,
  PenLine,
  Users,
  LogIn,
  Camera, // เพิ่ม Camera icon
  User,
} from "lucide-react";

import type {
  AdminProfileResponse,
  AdminProfileUpdateData,
} from "@/src/interfaces/adminprofile";
import {
  getAdminProfile,
  updateAdminProfile,
} from "@/src/services/http/adminservice";

// 2. Wrap ด้วย App component
export default function AdminProfilePage() {
  return (
    <App>
      <AdminProfileContent />
    </App>
  );
}

// 3. แยก Logic ออกมาไว้ใน Content component
function AdminProfileContent() {
  const { message: messageApi } = App.useApp(); // ดึง message api มาใช้
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<AdminProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prefixOptions, setPrefixOptions] = useState<
    { label: string; value: string }[]
  >([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [formData, setFormData] = useState<AdminProfileUpdateData>({
    prefix: "",
    firstName: "",
    lastName: "",
    phone: "",
    notes: "",
    active: true,
    email: "",
  });

  const fetchAdminProfile = async () => {
    try {
      setIsLoading(true);
      const data = await getAdminProfile();
      setProfile(data);
      setProfileImage(data.profile_image ?? null);
      setFormData({
        prefix: data.prefix,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        notes: data.notes,
        active: data.active,
        email: data.email,
        profile_image: data.profile_image,
      });
    } catch (err) {
      messageApi.error("ไม่สามารถโหลดข้อมูลโปรไฟล์ได้");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getPrefixes()
      .then((data) =>
        setPrefixOptions(
          data.map((p) => ({
            label: p.prefix,
            value: p.prefix,
          }))
        )
      )
      .catch(() => messageApi.error("โหลดคำนำหน้าไม่สำเร็จ"));
  }, [messageApi]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push("/login");
    if (isAuthenticated) fetchAdminProfile();
  }, [authLoading, isAuthenticated, router]);

  const handleSave = async () => {
    if (!formData.prefix.trim()) return messageApi.error("กรุณาเลือกคำนำหน้า");
    if (!formData.firstName.trim()) return messageApi.error("กรุณากรอกชื่อจริง");
    if (!formData.lastName.trim()) return messageApi.error("กรุณากรอกนามสกุล");
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email || !emailRegex.test(formData.email)) {
      return messageApi.error("รูปแบบอีเมลไม่ถูกต้อง");
    }
    if (!formData.phone || !/^[0-9]{10}$/.test(formData.phone)) {
      return messageApi.error("เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก");
    }

    try {
      setSaving(true);
      await updateAdminProfile({
        prefix: formData.prefix,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        notes: formData.notes,
        active: formData.active,
        email: formData.email,
        profile_image: profileImage,
      });
      messageApi.success("บันทึกข้อมูลสำเร็จ");
      setEditMode(false);
      await fetchAdminProfile();
    } catch (err) {
      messageApi.error("บันทึกข้อมูลล้มเหลว");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || isLoading)
    return <div className="p-10 text-center text-gray-500">กำลังโหลด...</div>;
  if (!profile) return <div className="p-10 text-center">ไม่พบข้อมูล</div>;

  return (
    <div className="pb-6">
      {/* TOP BAR */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex gap-2 ml-auto">
          {!editMode ? (
            <button
              data-testid="edit-admin-btn"
              onClick={() => setEditMode(true)}
              className="rounded-full bg-[#F26522] px-6 py-2 text-xs font-medium text-white hover:bg-[#e05a1d] transition-all shadow-sm"
            >
              แก้ไข
            </button>
          ) : (
            <>
              <button
                onClick={() => setEditMode(false)}
                className="rounded-full border border-gray-300 px-6 py-2 text-xs font-medium text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-200"
              >
                ยกเลิก
              </button>
              <button
                data-testid="save-admin-btn"
                onClick={handleSave}
                disabled={saving}
                className="rounded-full bg-[#F26522] px-6 py-2 text-xs font-medium text-white hover:bg-[#e05a1d] transition-all shadow-sm"
              >
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN - PROFILE CARD */}
       <div className="lg:col-span-4 space-y-6 font-kanit">
  <div className="bg-white dark:bg-gray-800 rounded-[32px] p-8 shadow-sm border border-slate-100 dark:border-gray-700 text-center relative overflow-hidden">
    
    {/* 1. Profile Image / Placeholder Section */}
    <div className="relative w-32 h-32 mx-auto mb-6">
      <div className="w-full h-full rounded-full overflow-hidden border-4 border-[#fff2eb] dark:border-gray-700 bg-slate-50 dark:bg-gray-800 flex items-center justify-center relative shadow-inner">
        {profileImage ? (
          <Image src={profileImage} alt="Profile" fill className="object-cover" />
        ) : (
          <div className="flex flex-col items-center">
            <User size={60} className="text-slate-300 dark:text-gray-500" />
          </div>
        )}
      </div>

      {editMode && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              if (!e.target.files?.[0]) return;
              const url = await uploadToCloudinary(e.target.files[0]);
              setProfileImage(url);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-1 right-1 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#F26522] text-white shadow-lg hover:bg-[#e05a1d] transition-all active:scale-90 border-2 border-white dark:border-gray-800"
            title="เปลี่ยนรูปโปรไฟล์"
          >
            <Camera size={18} />
          </button>
        </>
      )}
    </div>

    {/* 2. Admin Info */}
    <div className="space-y-2 mb-8">
      <h2 className="text-xl font-semibold text-slate-800 dark:text-white tracking-tight">
        {profile.prefix} {profile.firstName} {profile.lastName}
      </h2>
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/30">
        <span className="w-2 h-2 rounded-full bg-[#F26522] "></span>
        <p className="text-[#F26522] font-medium text-[10px]">
          ผู้ดูแลระบบ (Admin)
        </p>
      </div>
    </div>

    {/* 3. Stats Section - ปรับให้เป็นเนื้อเดียวกับ Card */}
    <div className="space-y-3 pt-6 border-t border-slate-50 dark:border-gray-700/50">
      <StatRow label="ผู้ใช้ที่ดูแล" value={`${profile.totalManaged} คน`} Icon={Users} />
      <StatRow label="เข้าสู่ระบบล่าสุด" value={profile.lastLogin || "-"} Icon={LogIn} />
      <StatRow label="วันที่สร้างบัญชี" value={profile.createdAt} Icon={Calendar} />
    </div>
  </div>
</div>



        <div className="lg:col-span-8 space-y-6">
          {/* ส่วนรายละเอียดข้อมูลส่วนตัว (เหมือนเดิม) */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm">
            <h3 className="text-lg font-medium text-[#F26522] mb-6">
              ข้อมูลส่วนตัวและการติดต่อ
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Prefix + First + Last inline row */}
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                {editMode ? (
                  <div>
                    <p className="text-sm uppercase tracking-wide text-gray-400">
                      คำนำหน้า
                    </p>
                    <Select
                      value={formData.prefix || undefined}
                      placeholder="เลือกคำนำหน้า"
                      options={prefixOptions}
                      onChange={(value) =>
                        setFormData({ ...formData, prefix: value })
                      }
                      className="mt-1 w-full"
                    />
                  </div>
                ) : (
                  <DataField label="คำนำหน้า" value={profile.prefix} />
                )}

                {editMode ? (
                  <InputField
                    label="ชื่อจริง"
                    value={formData.firstName}
                    onChange={(v) => setFormData({ ...formData, firstName: v })}
                  />
                ) : (
                  <DataField label="ชื่อจริง" value={profile.firstName} />
                )}

                {editMode ? (
                  <InputField
                    label="นามสกุล"
                    value={formData.lastName}
                    onChange={(v) => setFormData({ ...formData, lastName: v })}
                  />
                ) : (
                  <DataField label="นามสกุล" value={profile.lastName} />
                )}
              </div>
              {editMode ? (
                <InputField
                  testId="email-input"
                  label="อีเมล"
                  value={formData.email}
                  onChange={(v) => setFormData({ ...formData, email: v })}
                />
              ) : (
                <DataField label="อีเมล" value={profile.email} Icon={Mail} />
              )}

              {editMode ? (
                <InputField
                  testId="phone-input"
                  label="เบอร์โทรศัพท์"
                  value={formData.phone}
                  onChange={(v) => setFormData({ ...formData, phone: v })}
                />
              ) : (
                <DataField
                  label="เบอร์โทรศัพท์"
                  value={profile.phone || "-"}
                  Icon={Phone}
                />
              )}

              <div className="md:col-span-2">
                {editMode ? (
                  <div className="space-y-2">
                    <p className="text-sm font-normal text-gray-400 uppercase tracking-wide">
                      หมายเหตุ / หน้าที่
                    </p>
                    <textarea
                      data-testid="notes-input"
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-[#F26522] outline-none dark:text-white"
                      rows={3}
                    />
                  </div>
                ) : (
                  <DataField
                    label="หมายเหตุ / หน้าที่"
                    value={profile.notes || "-"}
                    Icon={PenLine}
                  />
                )}
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-sm font-normal uppercase tracking-wide text-gray-400">
                  สถานะบัญชี
                </p>
                {editMode ? (
                  <div className="flex items-center gap-3 py-1">
                    <Toggle
                      checked={formData.active}
                      onChange={(v) => setFormData({ ...formData, active: v })}
                    />
                    <span className="text-sm font-medium dark:text-white">
                      {formData.active ? "เปิดการใช้งาน" : "ปิดการใช้งาน"}
                    </span>
                  </div>
                ) : (
                  <span
                    className={`text-sm inline-flex items-center font-medium ${
                      profile.active
                        ? "text-green-500"
                        : "text-slate-400"
                    }`}
                  >
                    <span className="mr-1.5">●</span>
                    {profile.active ? "ใช้งานอยู่ (Active)" : "ระงับการใช้งาน (Inactive)"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ADMIN LINKS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <QuickLinkCard
              href="/admin/manageuser"
              title="จัดการรายชื่อผู้ใช้"
              subtitle="Manage all user accounts"
              Icon={Users}
            />
            <QuickLinkCard
              href="/admin/register"
              title="เพิ่มผู้ใช้งานใหม่"
              subtitle="System configuration"
              Icon={PenLine}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* --- REUSABLE MINI COMPONENTS --- */

const DataField = ({
  label,
  value,
  Icon,
}: {
  label: string;
  value: string;
  Icon?: any;
}) => (
  <div className="flex flex-col">
    <p className="text-sm uppercase tracking-wide text-gray-400 flex items-center gap-1">
      {Icon && <Icon className="w-3 h-3" />}
      {label}
    </p>
    <p className="mt-1 text-sm font-normal text-gray-800 dark:text-gray-200">
      {value || "-"}
    </p>
  </div>
);

const InputField = ({
  label,
  value,
  onChange,
  testId
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  testId?: string;
}) => (
  <div>
    <p className="text-sm uppercase tracking-wide text-gray-400">{label}</p>
    <input
      data-testid={testId}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full rounded-xl border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm text-gray-800 dark:text-white bg-white dark:bg-gray-700 focus:ring-2 focus:ring-[#F26522] outline-none transition-all"
    />
  </div>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) => (
  <div>
    <p className="text-sm uppercase tracking-wide text-gray-400">{label}</p>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 w-full rounded-xl border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm text-gray-800 dark:text-white bg-white dark:bg-gray-700 focus:ring-2 focus:ring-[#F26522] outline-none transition-all"
    >
      <option value="">เลือก</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

const StatRow = ({
  label,
  value,
  Icon,
}: {
  label: string;
  value: string;
  Icon: any;
}) => (
    <div className="flex items-center justify-between">
    {/* ฝั่งซ้าย: ไอคอน และ ชื่อหัวข้อ (ชิดซ้าย) */}
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-slate-400 group-hover:text-[#F26522] transition-colors">
        <Icon size={18} strokeWidth={1.5} />
      </div>
      <div className="text-left">
        <p className="text-[10px] text-slate-400 dark:text-gray-500 uppercase tracking-wider font-medium">
          {label}
        </p>
      </div>
    </div>

    {/* ฝั่งขวา: ค่าข้อมูล/จำนวน (ชิดขวา) */}
    <div className="text-right">
      <p className="text-sm font-normal text-slate-700 dark:text-gray-200">
        {value}
      </p>
    </div>
  </div>
);

const QuickLinkCard = ({
  href,
  title,
  subtitle,
  Icon,
}: {
  href: string;
  title: string;
  subtitle: string;
  Icon: any;
}) => (
  <a
    href={href}
    className="group flex items-center justify-between bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm hover:border-[#F26522] border border-transparent transition-all"
  >
    <div className="flex items-center gap-4">
      <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-900/20 text-[#F26522]">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-base font-medium text-slate-800 dark:text-white">
          {title}
        </p>
        <p className="text-xs text-slate-400 uppercase tracking-tighter">
          {subtitle}
        </p>
      </div>
    </div>
    <span className="text-[#F26522] opacity-0 group-hover:opacity-100 transition-all">
      →
    </span>
  </a>
);

const Toggle = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <button
    onClick={() => onChange(!checked)}
    className={`w-11 h-6 flex items-center rounded-full p-1 transition-all ${
      checked ? "bg-green-500" : "bg-gray-300"
    }`}
  >
    <div
      className={`bg-white w-4 h-4 rounded-full shadow-md transition-all ${
        checked ? "translate-x-5" : "translate-x-0"
      }`}
    />
  </button>
);
