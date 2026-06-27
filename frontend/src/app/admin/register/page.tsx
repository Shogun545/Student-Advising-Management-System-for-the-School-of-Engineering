"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/contexts/AuthContext";
import {
  ConfigProvider,
  Select,
  Input,
  Button,
  DatePicker,
  message,
  Form,
  Divider,
} from "antd";
import { ArrowLeftOutlined, SaveOutlined } from "@ant-design/icons";
import { registerNewUser,  getAdvisors } from "@/src/services/http/adminusers";
import { getMajors,getPrefixes, getDepartments } from "@/src/services/http/masterservice";
import { MajorEntry, PrefixEntry, DepartmentEntry, CreateUserRequest } from "@/src/interfaces/adminusers";

export default function AdminRegisterPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [majors, setMajors] = useState<MajorEntry[]>([]);
  const [prefixes, setPrefixes] = useState<PrefixEntry[]>([]);
  const [departments, setDepartments] = useState<DepartmentEntry[]>([]);
  const [advisors, setAdvisors] = useState<any[]>([]); // สำหรับเก็บรายชื่ออาจารย์
  
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    if (isAuthenticated && user?.role !== "Admin") {
      //message.error("คุณไม่มีสิทธิ์เข้าถึงหน้านี้");
      router.push("/login");
    }

    const fetchInitialData = async () => {
      try {
        const [majorData, prefixData, deptData, advisorData] = await Promise.all([
          getMajors(),
          getPrefixes(),
          getDepartments(),
          getAdvisors(), // ดึงข้อมูลอาจารย์เพิ่ม
        ]);
        setMajors(majorData);
        setPrefixes(prefixData);
        setDepartments(deptData);
        setAdvisors(advisorData);
      } catch (e) {
        message.error("ไม่สามารถโหลดข้อมูลพื้นฐานได้");
      }
    };
    fetchInitialData();
  }, [isAuthenticated, user, router]);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const payload: CreateUserRequest = {
        ...values,
        prefix_id: Number(values.prefix_id),
        role_id: Number(values.role_id),
        major_id: Number(values.major_id),
      department_id: values.department_id
       ? Number(values.department_id) 
       : null,
        year_of_study: values.year_of_study ? Number(values.year_of_study) : 0,
        advisor_profile_id: values.advisor_profile_id ? Number(values.advisor_profile_id) : null,
        manager_id: user?.id ? Number(user.id) : 1,
        birthday: values.birthday ? values.birthday.format("YYYY-MM-DD") : "",
        office_room: values.office_room || "",
        specialties: values.specialties || "", 
      };

      await registerNewUser(payload);
      messageApi.success("ลงทะเบียนผู้ใช้งานใหม่สำเร็จ");
      setTimeout(() => {
        router.push("/admin/manageuser");
      }, 2000);

    } catch (error: any) {
      const errorMsg = error.response?.data?.error || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      messageApi.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfigProvider componentSize="large" theme={{ token: { colorPrimary: "#F26522", borderRadius: 8, controlHeight: 44, controlHeightLG: 44 } }}>
      {contextHolder}
      {/* ปรับเป็นแบบไม่มีกรอก (No Background/Shadow) และขยายกว้างออกข้าง */}
      <div className="max-w-7xl mx-auto py-10 px-4 min-h-screen">
        
        {/* Header Section */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-6">
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => router.back()}
              type="text"
              className="hover:bg-black/5 p-4 flex items-center justify-center text-slate-600"
            />
         
          </div>
          <div className="flex gap-4">
            <Button onClick={() => router.back()} size="middle" className="px-8 border-slate-300">ยกเลิก</Button>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={loading}
              onClick={() => form.submit()}
              size="middle"
              className="px-10 bg-[#F26522] font-semibold"
            >
              บันทึกข้อมูล
            </Button>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ role_id: 2 }}
          requiredMark={false}
        >
          {/* ข้อมูลพื้นฐาน */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
            <div className="lg:col-span-1">
              <h3 className="text-xl font-medium text-slate-700 mb-2">ข้อมูลพื้นฐาน</h3>
              <p className="text-sm text-slate-500 leading-relaxed">ระบุข้อมูลส่วนตัวและรหัสประจำตัว</p>
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Form.Item label="รหัสประจำตัว (SUT ID)" name="sut_id" rules={[{ required: true, message: "กรุณากรอก SUT ID" }]}>
                <Input placeholder="เช่น B62XXXXX" className="bg-transparent" />
              </Form.Item>

              <Form.Item label="คำนำหน้า" name="prefix_id" rules={[{ required: true, message: "เลือกคำนำหน้า" }]}>
                <Select
                  placeholder="เลือกคำนำหน้า"
                  options={prefixes.map(p => ({ value: p.id, label: p.prefix }))} 
                />
              </Form.Item>

              <Form.Item label="ชื่อจริง" name="first_name" rules={[{ required: true }]}>
                <Input placeholder="ชื่อ" className="bg-transparent" />
              </Form.Item>

              <Form.Item label="นามสกุล" name="last_name" rules={[{ required: true }]}>
                <Input placeholder="นามสกุล" className="bg-transparent" />
              </Form.Item>

              <Form.Item label="อีเมลมหาวิทยาลัย" name="email" rules={[{ required: true, type: "email" }]}>
                <Input placeholder="example@sut.ac.th" className="bg-transparent" />
              </Form.Item>

              <Form.Item label="รหัสผ่านชั่วคราว" name="password" rules={[{ required: true, min: 8 }]}>
                <Input.Password placeholder="8 ตัวอักษรขึ้นไป" className="bg-transparent" />
              </Form.Item>

              <Form.Item label="วันเกิด" name="birthday" rules={[{ required: true }]}> 
                <DatePicker className="w-full bg-transparent" placeholder="เลือกวันที่" />
              </Form.Item>

              <Form.Item label="เบอร์โทรศัพท์" name="phone" rules={[{ required: true, pattern: /^\d{10}$/, message: "เบอร์โทรศัพท์ 10 หลัก" }]}> 
                <Input placeholder="08XXXXXXXX" className="bg-transparent" />
              </Form.Item>
            </div>
          </div>

          <Divider className="my-12 border-slate-200" />
          <Form.Item label="ผู้ดูแลที่ทำรายการ (Manager/Admin)">
            <Input
              value={user ? `Admin ID: ${user.id}` : "กำลังโหลดข้อมูล..."}
              disabled
              className="bg-slate-50 border-slate-200 text-[#F26522] font-normal"
            />
          </Form.Item>
          {/* บทบาทและวิชาการ */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-12 pb-10">
            <div className="lg:col-span-1">
              <h3 className="text-xl font-medium text-slate-700 mb-2">บทบาทและวิชาการ</h3>
              <p className="text-sm text-slate-500 leading-relaxed">กำหนดสาขาวิชาและหน้าที่</p>
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Form.Item label="สาขาวิชา (Major)" name="major_id" rules={[{ required: true }]}> 
                <Select
                  placeholder="เลือกสาขาวิชา"
                  options={majors.map((m) => ({ value: m.ID, label: m.major }))}
                />
              </Form.Item>

              <Form.Item label="บทบาทผู้ใช้งาน" name="role_id" rules={[{ required: true }]}> 
                <Select
                  options={[
                    { value: 1, label: "Admin" },
                    { value: 2, label: "Student" },
                    { value: 3, label: "Advisor" }
                  ]}
                  onChange={() => form.setFieldsValue({ year_of_study: null, advisor_profile_id: null, office_room: null })}
                />
              </Form.Item>

              <Form.Item noStyle shouldUpdate={(prev, curr) => prev.role_id !== curr.role_id}>
                {({ getFieldValue }) => {
                  const roleId = getFieldValue("role_id");
                  if (roleId === 1) {
                    return (
                      // ค้นหาส่วนที่แสดง Department ใน Form
                  <Form.Item
                    label="หน่วยงาน (Department)"
                    name="department_id"
                    rules={[
                      { required: true, message: "กรุณาเลือกหน่วยงาน" }
                    ]}
                  >
                        <Select
                          placeholder="เลือกหน่วยงาน"
                          options={departments.map((d: any) => ({
                            value: d.id ?? d.ID,
                        label: d.department ?? d.name ?? d.Name ?? d.department_name,
                          }))}
                      optionLabelProp="label"
                        />
                      </Form.Item>
                    );
                  }
                  if (roleId === 2) {
                    return (
                      <>
                        <Form.Item label="ชั้นปี" name="year_of_study" rules={[{ required: true }]}> 
                          <Input type="number" className="bg-transparent" />
                        </Form.Item>
                        
                        {/* Dropdown เลือกอาจารย์ที่ปรึกษา */}
                        <Form.Item label="อาจารย์ที่ปรึกษา" name="advisor_profile_id" rules={[{ required: true }]}> 
                          <Select
                            showSearch
                            placeholder="ค้นหาชื่ออาจารย์"
                            optionFilterProp="label"
                            filterOption={(input, option) =>
                              (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                            }
                            options={advisors.map((adv) => ({
                              value: adv.id || adv.ID,
                              label: `${adv.first_name} ${adv.last_name}`,
                            }))}
                          />
                        </Form.Item>
                      </>
                    );
                  }
                  if (roleId === 3) {
                    return (
                      <>
                        <Form.Item label="ห้องทำงาน" name="office_room" rules={[{ required: true }]}> 
                          <Input placeholder="เช่น E1-101" className="bg-transparent" />
                        </Form.Item>
      
      {/* ต้องใช้ name="specialties" เท่านั้น */}
      <Form.Item 
        label="ความสามารถพิเศษ" 
        name="specialties" 
        rules={[{ required: true, message: "กรุณาระบุความเชี่ยวชาญ" }]}
      >
        <Input placeholder="ระบุทักษะพิเศษ" className="bg-transparent" />
                        </Form.Item>
                      </>
                    );
                  }
                  return null;
                }}
              </Form.Item>
            </div>
          </div>
        </Form>
      </div>
    </ConfigProvider>
  );
}