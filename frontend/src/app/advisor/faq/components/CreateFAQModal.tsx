"use client";

import {
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Button,
  Divider,
  message,
} from "antd";
import { useEffect, useState, useCallback } from "react";
import {
  PlusOutlined,
  SaveOutlined,
  QuestionCircleOutlined,
  SettingOutlined,
  EditOutlined,
} from "@ant-design/icons";

import {
  createFAQ,
  updateFAQ, // ✅ ต้องมี
  getTopics,
  Topic,
} from "@/src/services/http/faq";
import { CreateFAQPayload } from "@/src/interfaces/faq";

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;

  mode: "create" | "edit";
  initialData?: {
    id: number;
    question: string;
    answer: string;
    topic_id: number;
    status: "Draft" | "Published" | "Hidden";
    is_pinned: boolean;
  };
};

export default function CreateFAQModal({
  open,
  onClose,
  onSuccess,
  mode,
  initialData,
}: Props) {
  // ✅ ต้องอยู่บนสุด
  const [form] = Form.useForm<CreateFAQPayload>();

  const [topicList, setTopicList] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const fetchTopics = useCallback(async () => {
    try {
      const data = await getTopics();
      setTopicList(data);
    } catch (err) {
      console.error(err);
      messageApi.error("ไม่สามารถโหลดหัวข้อการปรึกษาได้");
    }
  }, [messageApi]);

  // ✅ โหลด topic + fill form
  useEffect(() => {
    if (!open) return;

    fetchTopics();

    if (mode === "edit" && initialData) {
      form.setFieldsValue({
        question: initialData.question,
        answer: initialData.answer,
        topic_id: initialData.topic_id,
        status: initialData.status,
        is_pinned: initialData.is_pinned,
      });
    }

    if (mode === "create") {
      form.resetFields();
    }
  }, [open, mode, initialData, fetchTopics, form]);

  const handleSubmit = async (values: CreateFAQPayload) => {
    try {
      setLoading(true);

      if (mode === "create") {
        await createFAQ({
          ...values,
          is_pinned: Boolean(values.is_pinned),
          status: values.status ?? "Draft",
        });
        messageApi.success("สร้าง FAQ เรียบร้อยแล้ว");
      }

      if (mode === "edit" && initialData) {
        await updateFAQ(initialData.id, {
          ...values,
          is_pinned: Boolean(values.is_pinned),
        });
        messageApi.success("อัปเดต FAQ เรียบร้อยแล้ว");
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      messageApi.error("ไม่สามารถบันทึกข้อมูลได้");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={680}
      centered
      maskClosable={false}
      destroyOnHidden
      title={
        <div className="flex items-center gap-3 py-2">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
            {mode === "create" ? <PlusOutlined /> : <EditOutlined />}
          </div>
          <div>
            <div className="text-lg font-semibold">
              {mode === "create"
                ? "เพิ่มคำถามที่พบบ่อย (FAQ)"
                : "แก้ไขคำถาม (FAQ)"}
            </div>
            <div className="text-xs text-gray-400">
              {mode === "create"
                ? "สร้างคลังความรู้เพื่อช่วยเหลือนักศึกษา"
                : "แก้ไขข้อมูลคำถาม"}
            </div>
          </div>
        </div>
      }
    >
      {contextHolder}
      <Divider />

      <Form
        form={form} // ✅ สำคัญมาก
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          is_pinned: false,
          status: "Draft",
        }}
      >
        {/* Content */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4 font-medium">
            <QuestionCircleOutlined className="text-blue-500" />
            เนื้อหาคำถามและคำตอบ
          </div>

          <Form.Item
            name="question"
            label="หัวข้อคำถาม"
            rules={[{ required: true, message: "กรุณาระบุคำถาม" }]}
          >
            <Input size="large" />
          </Form.Item>

          <Form.Item
            name="topic_id"
            label="หมวดหมู่หลัก"
            rules={[{ required: true }]}
          >
            <Select
              size="large"
              options={topicList.map((t) => ({
                value: t.id,
                label: t.topic,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="answer"
            label="คำตอบ"
            rules={[{ required: true, message: "กรุณาระบุคำตอบ" }]}
          >
            <Input.TextArea rows={5} maxLength={1000} showCount />
          </Form.Item>
        </div>

        {/* Config */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4 font-medium">
            <SettingOutlined className="text-orange-500" />
            การตั้งค่าการแสดงผล
          </div>

          <Form.Item name="status" label="สถานะ">
            <Select
              size="large"
              options={[
                { value: "Draft", label: "ฉบับร่าง" },
                { value: "Published", label: "เผยเเพร่เป็นสาธารณะ" },
                { value: "Hidden", label: "ซ่อน" },
              ]}
            />
          </Form.Item>
          <div className="">
            <span>ปักหมุด FAQ นี้</span>
          </div>
          <Form.Item
            name="is_pinned"
            valuePropName="checked"
            noStyle
          >
            <Switch />
          </Form.Item>



        </div>

        <div className="flex justify-end gap-3">
          <Button onClick={onClose}>ยกเลิก</Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            icon={<SaveOutlined />}
          >
            {mode === "create" ? "บันทึก" : "บันทึกการแก้ไข"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
