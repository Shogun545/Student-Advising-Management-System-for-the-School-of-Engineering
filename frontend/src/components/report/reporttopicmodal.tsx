"use client";

import {
  Modal,
  Table,
  Button,
  Input,
  Popconfirm,
  Space,
  Tooltip,
  Tag,
  App,
} from "antd";
import { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/src/services/http/apiclient";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";

const { TextArea } = Input;

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function ReportTopicModal({ open, onClose }: Props) {
  // ✅ FIX: ใช้ message จาก App context
  const { message } = App.useApp();

  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // form state
  const [newTopic, setNewTopic] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const isEditing = useMemo(() => editingId !== null, [editingId]);

  const loadTopics = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get("/api/report-topics");
      setTopics(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to load topics", error);
      message.error("โหลดข้อมูล Topic ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadTopics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const resetForm = () => {
    setNewTopic("");
    setNewDescription("");
    setEditingId(null);
  };

  const handleAdd = async () => {
    if (!newTopic.trim()) {
      message.warning("กรุณากรอกชื่อ Topic");
      return;
    }

    try {
      setLoading(true);
      await apiClient.post("/api/report-topics", {
        reporttopic_name: newTopic.trim(),
        description: newDescription.trim(),
      });

      message.success("เพิ่ม Topic สำเร็จ");
      resetForm();
      await loadTopics();
    } catch (err) {
      message.error("เพิ่ม Topic ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingId || !newTopic.trim()) {
      message.warning("กรุณากรอกชื่อ Topic");
      return;
    }

    try {
      setLoading(true);
      await apiClient.patch(`/api/report-topics/${editingId}`, {
        reporttopic_name: newTopic.trim(),
        description: newDescription.trim(),
      });

      message.success("อัปเดต Topic สำเร็จ");
      resetForm();
      await loadTopics();
    } catch (err) {
      message.error("อัปเดต Topic ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setLoading(true);
      await apiClient.delete(`/api/report-topics/${id}`);
      message.success("ลบ Topic สำเร็จ");
      await loadTopics();
    } catch (err) {
      message.error("ลบ Topic ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        resetForm();
        onClose();
      }}
      footer={null}
      width={780}
      title={
        <div className="flex flex-col">
          <span className="text-lg font-semibold text-gray-900">
            Manage Report Topics
          </span>
          <span className="text-xs text-gray-400">
            เพิ่ม / แก้ไข / ลบหัวข้อ Topic สำหรับรายงาน
          </span>
        </div>
      }
    >
      {/* ===== Form Section ===== */}
      <div className="mb-6 rounded-2xl border border-gray-100 bg-gradient-to-b from-gray-50 to-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">
              {isEditing ? "Editing Topic" : "เพิ่มหมวดหมู่ใหม่"}
            </span>
            {isEditing && (
              <Tag color="orange" className="rounded-full px-2">
                Editing
              </Tag>
            )}
          </div>

          {isEditing && (
            <Button onClick={resetForm} className="rounded-xl">
              Cancel
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-1">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              ชื่อหมวดหมู่
            </p>
            <Input
              size="large"
              placeholder="ชื่อหมวดหมู่..."
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              className="rounded-xl"
            />
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              Description (optional)
            </p>
            <TextArea
              rows={3}
              placeholder="รายละเอียดของ Topic นี้..."
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="rounded-xl"
            />
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <Button
            type="primary"
            size="large"
            loading={loading}
            onClick={isEditing ? handleUpdate : handleAdd}
            icon={isEditing ? <EditOutlined /> : <PlusOutlined />}
            className="rounded-xl bg-orange-500 hover:bg-orange-600 border-none shadow-sm"
          >
            {isEditing ? "อัพเดตหมวดหมู่" : "เพิ่มหมวดหมู่"}
          </Button>
        </div>
      </div>

      {/* ===== Table Section ===== */}
      <div className="rounded-2xl border border-gray-100 overflow-hidden">
        <Table
          rowKey="ID"
          dataSource={topics}
          loading={loading}
          pagination={{ pageSize: 6, showSizeChanger: false }}
          className="modern-topic-table"
          // ✅ optional: กันตารางล้นเวลา responsive
          scroll={{ x: "max-content" }}
          columns={[
            {
              title: "Topic Name",
              dataIndex: "reporttopic_name",
              width: 240,
              render: (text) => (
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-900">{text}</span>
                  <span className="text-xs text-gray-400">หัวข้อรายงาน</span>
                </div>
              ),
            },
            {
              title: "Description",
              dataIndex: "description",
              render: (text) => (
                <Tooltip title={text || ""}>
                  <span className="text-gray-600 text-sm line-clamp-2">
                    {text || "-"}
                  </span>
                </Tooltip>
              ),
            },
            {
              title: "Action",
              width: 180,
              align: "center" as const,
              render: (_, r) => (
                <Space>
                  <Button
                    size="middle"
                    icon={<EditOutlined />}
                    className="rounded-xl"
                    onClick={() => {
                      setEditingId(r.ID);
                      setNewTopic(r.reporttopic_name);
                      setNewDescription(r.description || "");
                    }}
                  >
                    แก้ไข
                  </Button>

                  <Popconfirm
                    title="Delete this topic?"
                    description="ลบแล้วไม่สามารถกู้คืนได้"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDelete(r.ID)}
                  >
                    <Button
                      danger
                      size="middle"
                      icon={<DeleteOutlined />}
                      className="rounded-xl"
                    >
                      ลบ
                    </Button>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />

        <style jsx global>{`
          .modern-topic-table .ant-table-thead > tr > th {
            background: #fafafa !important;
            border-bottom: 1px solid #f3f4f6 !important;
            font-size: 11px;
            color: #6b7280 !important;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.08em;
          }
          .modern-topic-table .ant-table-tbody > tr > td {
            padding: 16px !important;
            border-bottom: 1px solid #f9fafb !important;
          }
          .modern-topic-table .ant-table-tbody > tr:hover > td {
            background: rgba(249, 115, 22, 0.06) !important;
          }
        `}</style>
      </div>
    </Modal>
  );
}
