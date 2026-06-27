import { useEffect, useState } from "react";
import { Modal, Select, Button, Divider, Popconfirm, Tag, Tooltip } from "antd";
import {
  DownloadOutlined,
  CloseOutlined,
  UserOutlined,
  MailOutlined,
  CalendarOutlined,
  FileTextOutlined,
  EyeOutlined,
  DeleteOutlined
} from "@ant-design/icons";
import dayjs from "dayjs";
import { apiClient } from "@/src/services/http/apiclient";
import { updateReportStatus } from "@/src/services/http/report";

const { Option } = Select;

type Props = {
  open: boolean;
  onClose: () => void;
  report: any;
  onUpdated: () => void;
};

// Helper Component สำหรับการแสดงข้อมูลเป็น Item
const InfoItem = ({ icon, label, value }: { icon: any, label: string, value: string | number }) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1">
      {icon} {label}
    </span>
    <span className="text-sm font-semibold text-gray-700">{value || "-"}</span>
  </div>
);

export default function ReportModalAntd({
  open,
  onClose,
  report,
  onUpdated,
}: Props) {
  const [statuses, setStatuses] = useState<any[]>([]);
  const [statusId, setStatusId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const res = await apiClient.get("/api/report-status");
        setStatuses(res.data);
      } catch (err) {
        console.error("Failed to load statuses", err);
      }
    };
    if (open) loadStatuses();
  }, [open]);

  useEffect(() => {
    if (report?.status?.id) {
      setStatusId(report.status.id);
    }
  }, [report]);

  const handleDelete = async () => {
    if (!report) return;
    try {
      setLoading(true);
      await apiClient.delete(`/api/reports/${report.ID}`);
      onUpdated();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!statusId || !report) return;
    try {
      setLoading(true);
      await updateReportStatus(report.ID, statusId);
      onUpdated();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const toAttachmentUrl = (url: string) => {
    return url.replace("/image/upload/", "/image/upload/fl_attachment/");
  };

  const handleDownloadAll = () => {
    if (!report?.images?.length) return;
    report.images.forEach((img: any) => {
      const link = document.createElement("a");
      link.href = toAttachmentUrl(img.file_url);
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  const statusLabelMap: Record<number, string> = {
    1: "รอดำเนินการ",
    2: "กำลังดำเนินการ",
    3: "แก้ไขปัญหาสำเร็จ",
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={850}
      centered
      closeIcon={<div className="hover:bg-gray-100 p-2 rounded-full transition-colors"><CloseOutlined /></div>}
      title={
        <div className="flex items-center gap-2">
          <div className="w-2 h-6 bg-orange-500 rounded-full" />
          <span className="text-xl font-medium text-gray-800">Report Details</span>
        </div>
      }
    >
      {!report ? null : (
        <div className="py-2">
          {/* Section 1: Top Banner / Header */}
          <div className="flex justify-between items-start mb-6 bg-gray-50 p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 flex-1">
              <InfoItem icon={<FileTextOutlined />} label="Issue ID" value={`#${report.ID}`} />
              <InfoItem icon={<CalendarOutlined />} label="รายงานเมื่อ" value={dayjs(report.CreatedAt).format("DD MMM YYYY · HH:mm")} />
              <InfoItem icon={<Tag color="blue" />} label="หัวข้อปัญหา" value={report.topic?.reporttopic_name} />
              <InfoItem icon={<UserOutlined />} label="รายงานโดย" value={`${report.user?.first_name} ${report.user?.last_name}`} />
              <InfoItem icon={<MailOutlined />} label="Email" value={report.user?.email} />
              <InfoItem icon={<UserOutlined />} label="ID" value={report.user?.sut_id} />
            </div>
          </div>

          {/* Section 2: Title & Description */}
          <div className="px-2 mb-6">
            <h3 className="text-lg font-medium text-gray-800 mb-2">{report.title}</h3>
            <div className="bg-white border border-gray-200 rounded-xl p-5 text-gray-600 leading-relaxed shadow-inner min-h-[150px] whitespace-pre-wrap text-sm">
              {report.description || "No description provided."}
            </div>
          </div>

          {/* Section 3: Attachments */}
          {report.images?.length > 0 && (
            <div className="px-2 mb-8">
              <div className="flex justify-between items-end mb-3">
                <span className="text-sm font-bold text-gray-700 uppercase tracking-widest">Attachments ({report.images.length})</span>
                <Button
                  type="link"
                  size="small"
                  icon={<DownloadOutlined />}
                  onClick={handleDownloadAll}
                  className="text-orange-500 font-medium"
                >
                  Download All
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {report.images.map((img: any) => (
                  <div
                    key={img.file_url}
                    className="group relative border border-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all aspect-square"
                    onClick={() => window.open(img.file_url, "_blank")}
                  >
                    <img
                      src={img.file_url}
                      alt="attachment"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <EyeOutlined className="text-white text-xl" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Divider className="my-6" />

          {/* Footer Actions */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50 -mx-6 -mb-6 p-6 rounded-b-2xl">
            <div className="flex items-center gap-4 bg-white p-2 px-4 rounded-xl border border-gray-200 shadow-sm w-full sm:w-auto">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-tighter">สถานะ</span>
              <Select
                variant="borderless"
                style={{ width: 160 }}
                value={statusId}
                onChange={setStatusId}
                className="font-medium text-blue-600"
                options={statuses.map((s: any) => ({
                  value: s.ID,
                  label: statusLabelMap[s.ID] ?? s.reportstatus_name, // ✅ label ที่ตั้งเอง
                }))}
              />

            </div>

            <div className="flex gap-3 w-full sm:w-auto justify-end">
              <Popconfirm
                title="Delete this report"
                description="This action cannot be undone."
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true, loading: loading }}
                onConfirm={handleDelete}
              >
                <Tooltip title="Delete Report">
                  <Button
                    danger
                    icon={<DeleteOutlined />}
                    className="flex items-center justify-center h-10 w-10 rounded-xl"
                  />
                </Tooltip>
              </Popconfirm>

              <Button
                onClick={onClose}
                className="h-10 px-6 rounded-xl font-medium border-gray-300"
              >
                ยกเลิก
              </Button>

              <Button
                type="primary"
                loading={loading}
                onClick={handleSave}
                className="h-10 px-8 rounded-xl font-medium bg-orange-500 hover:bg-orange-600 border-none shadow-lg shadow-orange-200"
              >
                อัปเดตสถานะ
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}