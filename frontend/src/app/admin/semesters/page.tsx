"use client";

import { useState, useEffect } from "react";
import { Table, Button, Modal, Form, Input, DatePicker, message, Tag, Popconfirm } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { getSemestersApi, createSemesterApi, updateSemesterApi, deleteSemesterApi, setCurrentSemesterApi, Semester } from "@/src/services/http/semesterservice";

export default function SemesterPage() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Semester | null>(null);
  const [form] = Form.useForm();
  
  const [messageApi, contextHolder] = message.useMessage();

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getSemestersApi();
      setSemesters(data);
    } catch (error) {
      messageApi.error("โหลดข้อมูลล้มเหลว (ตรวจสอบ Backend ว่ารันอยู่หรือไม่)");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (values: any) => {
    const payload = {
      academic_year: values.academic_year,
      term: values.term,
      start_date: values.dateRange[0].format("YYYY-MM-DD"),
      end_date: values.dateRange[1].format("YYYY-MM-DD"),
    };

    try {
      if (editingItem) {
        await updateSemesterApi(editingItem.ID, payload);
        messageApi.success("แก้ไขสำเร็จ");
      } else {
        await createSemesterApi(payload);
        messageApi.success("เพิ่มสำเร็จ");
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      messageApi.error("ทำรายการไม่สำเร็จ");
    }
  };

  const handleSetCurrent = async (id: number) => {
    try {
      await setCurrentSemesterApi(id);
      messageApi.success("ตั้งค่าเทอมปัจจุบันเรียบร้อย");
      fetchData();
    } catch (error) {
      messageApi.error("ตั้งค่าไม่สำเร็จ");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteSemesterApi(id);
      messageApi.success("ลบสำเร็จ");
      fetchData();
    } catch (error) {
      messageApi.error("ลบไม่สำเร็จ");
    }
  };

  const openModal = (item: Semester | null) => {
    setEditingItem(item);
    if (item) {
      form.setFieldsValue({
        academic_year: item.academic_year,
        term: item.term,
        dateRange: [dayjs(item.start_date), dayjs(item.end_date)],
      });
    } else {
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const columns = [
    { title: "ปีการศึกษา", dataIndex: "academic_year", key: "academic_year", sorter: (a: any, b: any) => a.academic_year.localeCompare(b.academic_year) },
    { title: "เทอม", dataIndex: "term", key: "term", render: (t: string) => <Tag color="blue">{t}</Tag> },
    { title: "วันเริ่มต้น", dataIndex: "start_date", key: "start_date", render: (d: string) => dayjs(d).format("DD/MM/YYYY") },
    { title: "วันสิ้นสุด", dataIndex: "end_date", key: "end_date", render: (d: string) => dayjs(d).format("DD/MM/YYYY") },
    {
      title: "สถานะ",
      key: "status",
      render: (_: any, record: Semester) => (
        record.is_current ? <Tag color="green">ปัจจุบัน</Tag> : 
        <Button size="middle" icon={<CheckCircleOutlined />} onClick={() => handleSetCurrent(record.ID)}>ตั้งเป็นปัจจุบัน</Button>
      ),
    },
    {
      title: "จัดการ",
      key: "action",
      render: (_: any, record: Semester) => (
        <div className="flex gap-2">
          <Button icon={<EditOutlined />} size="middle" onClick={() => openModal(record)} />
          <Popconfirm title="ลบข้อมูล?" onConfirm={() => handleDelete(record.ID)} okText="ลบ" cancelText="ยกเลิก">
             <Button icon={<DeleteOutlined />} size="middle" danger />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <>
      {contextHolder}
      
      <div className="flex justify-end mb-4">
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal(null)}>เพิ่มภาคการศึกษา</Button>
      </div>
      
      <Table dataSource={semesters} columns={columns} rowKey="ID" loading={loading} />

      <Modal title={editingItem ? "แก้ไขภาคการศึกษา" : "เพิ่มภาคการศึกษา"} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="academic_year" label="ปีการศึกษา (พ.ศ.)" rules={[{ required: true }]}>
              <Input placeholder="เช่น 2567" />
            </Form.Item>
            <Form.Item name="term" label="เทอม" rules={[{ required: true }]}>
              <Input placeholder="เช่น 1" />
            </Form.Item>
          </div>
          <Form.Item name="dateRange" label="ช่วงเวลาเปิด-ปิดเทอม" rules={[{ required: true }]}>
            <DatePicker.RangePicker className="w-full" format="DD/MM/YYYY" />
          </Form.Item>
          <div className="flex justify-end gap-2 mt-4">
            <Button onClick={() => setIsModalOpen(false)}>ยกเลิก</Button>
            <Button type="primary" htmlType="submit">บันทึก</Button>
          </div>
        </Form>
      </Modal>
    </>
  );
}