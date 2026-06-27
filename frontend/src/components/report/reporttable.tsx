import { Table, Button, Typography, Tag, Space, Tooltip } from "antd";
import { EyeOutlined, FileTextOutlined, CalendarOutlined, UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import StatusBadge from "./statusbadge";

const { Text } = Typography;

type Props = {
  reports: any[];
  onEdit: (id: number) => void;
  loading?: boolean;
};

export default function ReportTable({ reports, onEdit, loading }: Props) {
  const columns = [
    {
      title: "ISSUE INFO",
      key: "info",
      width: 140,
      render: (_: any, r: any) => (
        <div className="flex flex-col gap-1">
          <Text className="text-gray-400 font-medium text-[11px] leading-none">
            {r.id || r.ID}
          </Text>
        </div>
      ),
    },
    {
      title: "หัวข้อปัญหา",
      dataIndex: "title",
      key: "title",
      render: (text: string, r: any) => (
        <div className="flex items-start gap-3 py-1">
          <div className="flex flex-col max-w-[300px]">
            <Text className="font-medium text-gray-800 text-sm leading-tight mb-1 truncate" title={text}>
              {text}
            </Text>
            <Text className="text-gray-400 text-[12px] flex items-center gap-1">
              <UserOutlined className="text-[10px]" />
              {r.user?.first_name} {r.user?.last_name}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "หมวดหมู่ปัญหา",
      key: "topic",
      width: 180,
      render: (_: any, r: any) => {
        const topicName = r.topic?.reporttopic_name || r.topic?.name || "General";
        return (
          <Tag className="border-none bg-blue-50 text-blue-600 rounded-full px-3 py-0.5 text-[11px] font-medium uppercase tracking-wider">
            {topicName}
          </Tag>
        );
      },
    },
    {
      title: "สถานะ",
      dataIndex: "status",
      key: "status",
      width: 150,
      render: (status: any) => (
        <div className="scale-95 origin-left">
          <StatusBadge status={status?.reportstatus_name || status?.name} />
        </div>
      ),
    },
    {
      title: "",
      key: "action",
      align: "right" as const,
      width: 100,
      render: (_: any, r: any) => (
        <Tooltip title="View Details">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => onEdit(r.id || r.ID)}
            className="hover:bg-orange-50 hover:text-orange-600 text-gray-400 rounded-full flex items-center justify-center transition-all"
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-100 overflow-hidden">
      <Table
        dataSource={reports}
        columns={columns}
        rowKey={(record) => record.id || record.ID}
        loading={loading}
        pagination={{
          pageSize: 8,
          showSizeChanger: false,
          placement: ["bottomCenter"], // ✅ แก้ไข Error เป็น Array ตามที่ TS แจ้งเตือน
          className: "custom-pagination py-6",
        }}
        className="modern-report-table"
        onRow={(record) => ({
          onClick: () => onEdit(record.id || record.ID),
          className: "cursor-pointer transition-colors",
        })}
      />

      <style jsx global>{`
        /* ปรับแต่ง Header ให้ดู Minimal */
        .modern-report-table .ant-table-thead > tr > th {
          background: #fafafa !important;
          color: #9ca3af !important;
          font-size: 11px !important;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 700;
          border-bottom: 1px solid #f3f4f6 !important;
          padding: 16px 24px !important;
        }

        /* ปรับแต่งแถวตาราง */
        .modern-report-table .ant-table-tbody > tr > td {
          border-bottom: 1px solid #f9fafb !important;
          padding: 14px 24px !important;
        }

        /* Hover Effect */
        .modern-report-table .ant-table-tbody > tr:hover > td {
          background: #fffaf5 !important;
        }

        /* Pagination Style */
        .custom-pagination .ant-pagination-item-active {
          border-color: #f97316 !important;
          background: #f97316 !important;
        }
        .custom-pagination .ant-pagination-item-active a {
          color: white !important;
        }
      `}</style>
    </div>
  );
}