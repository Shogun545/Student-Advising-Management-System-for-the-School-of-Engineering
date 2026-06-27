export default function StatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { dot: string; bg: string; text: string; label: string }
  > = {
    Resolved: {
      dot: "bg-green-500",
      bg: "bg-green-50",
      text: "text-green-700",
      label: "เสร็จสิ้น",
    },
    Pending: {
      dot: "bg-red-500",
      bg: "bg-red-50",
      text: "text-red-700",
      label: "รอดำเนินการ",
    },
    Inprogress: {
      dot: "bg-blue-500",
      bg: "bg-blue-50",
      text: "text-blue-700",
      label: "กำลังดำเนินการ",
    },
  };

  const style = config[status] || config["Pending"];

return (
  <span
    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold 
    whitespace-nowrap w-fit ${style.bg} ${style.text}`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
    {style.label}
  </span>
);

}
