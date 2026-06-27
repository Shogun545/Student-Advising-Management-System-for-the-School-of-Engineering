"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DatePicker, Select, Input, App, ConfigProvider } from "antd";
import dayjs from "dayjs";
import "dayjs/locale/th";
import {
  ChevronRight,
  ChevronLeft,
  Calendar as CalendarIcon,
  User,
  MapPin,
  FileUp,
  X,
} from "lucide-react";

import { fetchThaiHolidays } from '@/src/services/http/holidayacademiccalendar';
import { isDateHoliday, isDateFullyHoliday } from '@/src/services/http/advisornonavailabilityservice';

import * as AppointmentApi from "@/src/services/http/appointmentservice";
import { uploadToCloudinary } from "@/src/services/http/cloudinary";
import {
  Advisor,
  TimeSlotResponse,
  Category,
  Topic,
  StudentProfile,
} from "@/src/interfaces/appointment";

// Import Components
import AdvisorCard from "./components/advisorcard";
import TimeSlots from "./components/timeslots";
import BookingReview from "./components/bookingreview";
import { Holiday } from "@/src/interfaces/holidayacademiccalendar";

dayjs.locale("th");

export default function BookingPage() {
  const router = useRouter();

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#F26522",
          borderRadius: 16,
          fontFamily: "Kanit, sans-serif",
        },
        components: {
          Select: { controlHeight: 56 },
          DatePicker: { controlHeight: 56 },
        },
      }}
    >
      <App>
        <BookingContent router={router} />
      </App>
    </ConfigProvider>
  );
}

function BookingContent({ router }: { router: any }) {
  const { message } = App.useApp();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ข้อมูลสำหรับ Step 1 & 2 (อาจารย์และเวลา)
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [majors, setMajors] = useState<string[]>(["ทุกสาขาวิชา"]);
  const [activeMajor, setActiveMajor] = useState("ทุกสาขาวิชา");
  const [selectedAdvisor, setSelectedAdvisor] = useState<Advisor | null>(null);
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
  const [selectedSlotTime, setSelectedSlotTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<TimeSlotResponse[]>([]);

  // ข้อมูลสำหรับ Step 3 (รายละเอียดนักศึกษาและหัวข้อ)
  const [studentInfo, setStudentInfo] = useState<StudentProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<number | null>(null);
  const [description, setDescription] = useState("");

  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const [isOtherTopic, setIsOtherTopic] = useState(false);
  const [customTopic, setCustomTopic] = useState("");
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  const searchParams = useSearchParams();
  const rescheduleId = searchParams.get("rescheduleId"); // ดึง ID นัดหมายที่ต้องการเลื่อน

  // ค้นหาข้อมูล "อื่นๆ" จากรายการที่โหลดมาจริงจาก Backend
  const otherCategory = categories?.find((c) => c.category.includes("อื่นๆ"));
  const otherTopicFromDb = topics?.find((t) => t.topic.includes("อื่นๆ"));

  // ปรับปรุงการตรวจสอบหมวดหมู่อื่นๆ ให้เป็นแบบ Dynamic
  const isOtherCategory =
    selectedCategory && selectedCategory === otherCategory?.id;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFiles(true);
    const hide = message.loading("กำลังอัปโหลดไฟล์...", 0);

    try {
      const uploadPromises = Array.from(files).map((file) =>
        uploadToCloudinary(file)
      );
      const urls = await Promise.all(uploadPromises);
      setAttachmentUrls((prev) => [...prev, ...urls]);
      message.success("อัปโหลดไฟล์สำเร็จ");
    } catch (err) {
      message.error("เกิดข้อผิดพลาดในการอัปโหลด");
    } finally {
      setUploadingFiles(false);
      hide();
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [adv, maj] = await Promise.all([
          AppointmentApi.getAdvisors(),
          AppointmentApi.getMajors(),
        ]);
        setAdvisors(adv || []);
        setMajors(["ทุกสาขาวิชา", ...(maj?.map((m: any) => m.major) || [])]);
        // Load holidays for current and next year
        try {
          const y = dayjs().year();
          const res = await Promise.all([fetchThaiHolidays(y), fetchThaiHolidays(y + 1)]);
          setHolidays(res.flat());
        } catch (e) {
          // ignore holiday fetch errors (frontend will fallback)
        }
      } catch (err) {
        message.error("โหลดข้อมูลล้มเหลว");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [message]);

  useEffect(() => {
    const loadRescheduleData = async () => {
      // รับค่า advisorId จาก URL ที่ส่งมาจากหน้า List
      const advisorIdFromUrl = searchParams.get("advisorId");

      if (rescheduleId && advisors.length > 0) {
        try {
          const oldApp = await AppointmentApi.getAppointmentById(
            Number(rescheduleId)
          );

          // ค้นหาอาจารย์: พยายามหาจาก id ในข้อมูลนัดหมาย ถ้าไม่มีให้ใช้จาก URL
          const targetId = oldApp.advisor_user_id || Number(advisorIdFromUrl);
          const targetAdvisor = advisors.find((a) => a.id === targetId);

          if (targetAdvisor) {
            setSelectedAdvisor(targetAdvisor);
            setSelectedCategory(oldApp.category_id);
            setSelectedTopic(oldApp.topic_id);
            setDescription(oldApp.description);
            setCurrentStep(2); // ข้ามไป Step 2
          } else {
            // ถ้าหาไม่เจอจริงๆ ให้กลับไป Step 1 เพื่อเลือกอาจารย์ใหม่
            console.error("Advisor not found");
            setCurrentStep(1);
          }
        } catch (err) {
          console.error("Failed to load reschedule data", err);
        }
      }
    };
    loadRescheduleData();
  }, [rescheduleId, advisors, searchParams]);

  // 2. โหลดช่วงเวลาว่างเมื่อเลือกอาจารย์หรือวันที่ใน Step 2
  useEffect(() => {
    if (currentStep === 2 && selectedAdvisor) {
      setLoadingSlots(true);
      const dateStr = selectedDate.format("YYYY-MM-DD");
      // Only skip fetching slots if the date is a full-day holiday.
      if (isDateFullyHoliday(dateStr, holidays)) {
        setSlots([]);
        setLoadingSlots(false);
        return;
      }

      AppointmentApi.getAvailableSlots(
        selectedAdvisor.id,
        dateStr
      )
        .then(setSlots)
        .finally(() => setLoadingSlots(false));
    }
  }, [currentStep, selectedDate, selectedAdvisor, holidays]);

  // 3. โหลดหมวดหมู่และข้อมูลนักศึกษาเมื่อเข้าสู่ Step 3
  useEffect(() => {
    if (currentStep === 3) {
      Promise.all([
        AppointmentApi.getCategories(),
        AppointmentApi.getStudentProfile(),
      ]).then(([cats, profile]) => {
        setCategories(cats || []);
        setStudentInfo(profile);
      });
    }
  }, [currentStep]);

  // 4.โหลดหัวข้อตามหมวดหมู่ที่เลือก
  // แก้ไข useEffect สำหรับโหลดหัวข้อ (ประมาณบรรทัด 151)
useEffect(() => {
  const fetchTopics = async () => {
    if (!selectedCategory) return;

    try {
      const data = await AppointmentApi.getTopics(selectedCategory);
      // *** จุดสำคัญ: ต้องเก็บ data ลงใน topics state ด้วย ***
      setTopics(data || []);
      
      const currentCat = categories.find((c) => c.id === selectedCategory);
      const isOther = currentCat?.category.includes("อื่นๆ");
      setIsOtherTopic(isOther || false);

      if (isOther) {
        const otherTopic = data?.find((t: any) => t.topic.includes("อื่นๆ"));
        if (otherTopic) setSelectedTopic(otherTopic.id);
      }
    } catch (err) {
      console.error("Failed to load topics", err);
    }
  };
  fetchTopics();
}, [selectedCategory, categories]);

  const handleTopicChange = (value: number) => {
    setSelectedTopic(value);
    const selectedItem = topics?.find((t) => t.id === value);
    setIsOtherTopic(selectedItem?.topic.includes("อื่นๆ") || false);
  };

  const handleConfirmBooking = async () => {
    
   if (isOtherCategory) {
        if (!customTopic.trim()) return message.warning("กรุณาระบุหัวข้อของคุณ");
    } else {
        if (!selectedTopic) return message.warning("กรุณาเลือกหัวข้อ");
        if (isOtherTopic && !customTopic.trim()) return message.warning("กรุณาระบุหัวข้อเพิ่มเติม");
    }

  const hide = message.loading("กำลังบันทึกข้อมูล...", 0);
  setIsSubmitting(true);

    try {
      const selectedSlotData = slots.find(
        (s) => s.start_time === selectedSlotTime
      );
      const payload = {
        new_date: selectedDate.format("YYYY-MM-DD"),
        new_start_time: selectedSlotTime,
        new_end_time: selectedSlotData ? selectedSlotData.end_time : "00:00", // ดึงจาก API
      };

      if (rescheduleId) {
        if (!selectedSlotTime) {
          return message.warning("กรุณาเลือกช่วงเวลาที่ต้องการนัดพบ");
        }

        await AppointmentApi.rescheduleByStudent(Number(rescheduleId), {
          new_date: payload.new_date,
          new_start_time: selectedSlotTime,
          new_end_time: payload.new_end_time,
        });
        message.success("เสนอเวลาใหม่เรียบร้อยแล้ว!");
      // แก้ไขส่วนสร้าง Appointment ใน handleConfirmBooking (ประมาณบรรทัด 219)
} else {
  // 1. พยายามหา ID หัวข้อ "อื่นๆ" จากอาเรย์ topics ที่โหลดมา
  const foundOtherTopic = topics.find(t => t.topic.includes("อื่นๆ"));
  
  // 2. เลือก ID ที่จะส่ง: ถ้าหาเจอในลิสต์ให้ใช้ตัวนั้น ถ้าไม่เจอให้ใช้ค่าที่ถูกเลือกไว้ (selectedTopic)
  const finalTopicId = isOtherCategory 
    ? (foundOtherTopic?.id || selectedTopic)
    : selectedTopic;

  // 3. ป้องกันการส่งค่าว่าง (ถ้ายังไม่มี ID ให้ลองใช้ ID 6 หรือ 8 ตามโครงสร้าง DB ของคุณ)
  if (!finalTopicId) {
    return message.error("ไม่พบรหัสหัวข้อสำหรับการบันทึก กรุณาลองเลือกหมวดหมู่อีกครั้ง");
  }

  await AppointmentApi.createAppointment({
    advisor_id: selectedAdvisor?.id,
    category_id: selectedCategory,
    topic_id: finalTopicId, // ส่ง ID ที่เป็นตัวเลขเท่านั้น
    date: payload.new_date,
    start_time: payload.new_start_time,
    end_time: payload.new_end_time,
    description: (isOtherCategory || isOtherTopic)
      ? `[หัวข้อ: ${customTopic}] ${description}`
      : description,
    attachment_urls: attachmentUrls,
  });
  message.success("คุณทำการจองนัดหมายเรียบร้อยแล้ว!");
}

      hide();
      setTimeout(() => router.push("/student/appointments"), 1500);
    } catch (err: any) { // เพิ่ม : any ตรงนี้เพื่อปิด error เบื้องต้น
      hide();
      
      // ดึง message error จาก backend
      const errorMsg = err.response?.data?.error || "";
      
      // ตรวจสอบว่าถ้าเป็น error เรื่องจองซ้ำที่เราดักไว้ใน Backend
      if (errorMsg.includes("SLOT_ALREADY_BOOKED") || errorMsg.includes("ไม่สามารถจองได้")) {
        message.error("ขออภัย! เวลานี้เพิ่งถูกจองไปเมื่อสักครู่ กรุณาเลือกเวลาใหม่");
        setCurrentStep(2); // ส่งกลับไปหน้าเลือกเวลา
      } else {
        message.error("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
      }
    } finally {
      setIsSubmitting(false);
    }
};

  const selectedCategoryName =
    categories?.find((c) => c.id === selectedCategory)?.category || "";
  const selectedTopicName =
    selectedCategory === 6 || isOtherTopic
      ? customTopic
      : topics?.find((t) => t.id === selectedTopic)?.topic || "";

  return (
    <div className="min-h-screen bg-white p-6 md:p-12 flex flex-col items-center">
      <div className="max-w-6xl w-full flex flex-col pt-1 flex-1 pb-20">
        {/* Progress Bar */}
        <div className="space-y-6 mb-12">
          <div className="flex justify-between items-end">
            <span className="text-slate-500 font-normal">
              ขั้นตอนที่ {currentStep} จาก 4
            </span>
            <span className="text-[10px] font-normal text-slate-500 uppercase tracking-widest">
              {currentStep === 1 && "เลือกอาจารย์ที่ปรึกษา"}
              {currentStep === 2 && "เลือกวันและเวลา"}
              {currentStep === 3 && "ระบุรายละเอียด"}
              {currentStep === 4 && "สรุปและยืนยัน"}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#F26522] transition-all"
              style={{ width: `${(currentStep / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* --- STEP 1: เลือกอาจารย์ --- */}
        {currentStep === 1 && (
          <div className="space-y-10">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-slate-900">
                เลือกอาจารย์ที่ปรึกษา
              </h1>
              <p className="text-slate-400 text-sm font-light">
                กรุณาเลือกอาจารย์ที่คุณต้องการปรึกษา
                เพื่อเริ่มต้นการนัดหมายและรับคำแนะนำ
              </p>
            </div>

            <div className="flex flex-wrap gap-1">
              {majors?.map((m) => (
                <button
                  key={m}
                  onClick={() => setActiveMajor(m)}
                  className={`px-5 py-2 rounded-full text-sm border transition-all ${
                    activeMajor === m
                      ? "bg-[#F26522] text-white border-[#F26522]"
                      : "bg-white text-slate-500 border-slate-100 hover:border-orange-200"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {!loading &&
                advisors
                  ?.filter(
                    (a) =>
                      activeMajor === "ทุกสาขาวิชา" || a.major === activeMajor
                  )
                  .map((adv) => (
                    <AdvisorCard
                      key={adv.id}
                      advisor={adv}
                      isSelected={selectedAdvisor?.id === adv.id}
                      onSelect={setSelectedAdvisor}
                    />
                  ))}
            </div>
          </div>
        )}

        {/* --- STEP 2: เลือกวันและเวลา --- */}
        {currentStep === 2 && selectedAdvisor && (
          <div className="space-y-10">
            {/* --- ส่วนที่เพิ่มกลับเข้ามา: Advisor Info Card --- */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                  เลือกวันและเวลา
                </h1>
                <p className="text-slate-400 text-sm font-light">
                  กรุณาเลือกวันที่และช่วงเวลาที่คุณสะดวก
                </p>
              </div>

              {/* Advisor Info Card แบบย่อ */}
              <div className="relative flex items-center p-4 pr-10 rounded-[24px] border border-[#F26522] bg-orange-50/30 shadow-sm min-w-[320px]">
                <div className="relative h-14 w-14 rounded-full overflow-hidden bg-slate-100 flex-shrink-0 border-2 border-white shadow-sm">
                  {selectedAdvisor.profile_image ? (
                    <img
                      src={selectedAdvisor.profile_image}
                      className="h-full w-full object-cover"
                      alt="Advisor"
                    />
                  ) : (
                    <User size={24} className="text-slate-300 m-auto mt-2" />
                  )}
                </div>
                <div className="ml-4 flex-1">
                  <p className="font-normal text-slate-800 leading-tight">
                    {selectedAdvisor.prefix}
                    {selectedAdvisor.first_name} {selectedAdvisor.last_name}
                  </p>
                  <p className="text-[#F26522] font-normal uppercase text-[10px] mt-0.5">
                    {selectedAdvisor.major}
                  </p>
                  <div className="flex items-center mt-1 text-slate-400 text-[10px] gap-1">
                    <MapPin size={10} />
                    <span>
                      ห้องทำงาน: {selectedAdvisor.officeRoom || "ไม่ระบุ"}
                    </span>
                  </div>
                </div>
                <div className="absolute top-1/2 -translate-y-1/2 right-4"></div>
              </div>
            </div>
            {/* --- สิ้นสุดส่วนที่เพิ่ม --- */}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* ส่วน DatePicker และ TimeSlots เดิม... */}
              <div className="lg:col-span-4 space-y-4 bg-slate-50/50 p-8 rounded-[32px] border border-slate-100">
                <label className="text-sm font-normal text-slate-700 flex items-center gap-2">
                  <CalendarIcon size={18} className="text-[#F26522]" />{" "}
                  วันที่ต้องการนัดพบ
                </label>
                <DatePicker
                  className="w-full h-14 rounded-2xl border-none shadow-sm text-lg"
                  value={selectedDate}
                  format="DD / MM / YYYY"
                  onChange={(date) => date && setSelectedDate(date)}
                  allowClear={false}
                  disabledDate={(current) => {
                    if (!current) return true;
                    if (current < dayjs().startOf("day")) return true;
                    const dateStr = current.format("YYYY-MM-DD");
                    return isDateFullyHoliday(dateStr, holidays);
                  }}
                />
              </div>
              <div className="lg:col-span-8">
                <TimeSlots
                  slots={slots}
                  selectedSlot={selectedSlotTime}
                  onSelect={setSelectedSlotTime}
                  loading={loadingSlots}
                />
              </div>
            </div>
          </div>
        )}

        {/* --- STEP 3: ระบุรายละเอียด --- */}
        {currentStep === 3 && studentInfo && (
          <div className="space-y-12">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-slate-900">
                ระบุรายละเอียดการปรึกษา
              </h1>
            </div>

            <div className="bg-slate-50/80 p-6 rounded-[20px] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* bg-slate-50/80 ให้ความรู้สึกเทาอ่อนที่ดูสะอาดตา */}
              {/* border-slate-200 คือสีของกรอบเทาที่ตัดกับพื้นหลังได้ดี */}

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-medium tracking-wider">
                  ชื่อ-นามสกุล
                </label>
                <p className="font-medium text-slate-600">
                  {studentInfo.first_name} {studentInfo.last_name}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-medium tracking-wider">
                  รหัสนักศึกษา
                </label>
                <p className="font-medium text-slate-600">
                  {studentInfo.sut_id}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase font-medium tracking-wider">
                  สาขาวิชา
                </label>
                <p className="font-medium text-slate-600">
                  {studentInfo.major}
                </p>
              </div>
            </div>

            <div className="space-y-8">
              {/* เลือกหมวดหมู่ และ หัวข้อ */}
              <div className="space-y-4">
                <label className="text-sm font-medium text-slate-700">
                  หมวดหมู่การปรึกษา
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {categories?.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCategory(c.id)}
                      className={`px-6 py-2.5 rounded-full text-sm border ${
                        selectedCategory === c.id
                          ? "bg-[#F26522] text-white border-[#F26522]"
                          : "bg-white text-slate-500 border-slate-100"
                      }`}
                    >
                      {c.category}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-medium text-slate-700">
                  หัวข้อที่ต้องการปรึกษา
                </label>
                {isOtherCategory ? (
                  <Input
                    className="h-14 rounded-2xl"
                    placeholder="ระบุหัวข้อ..."
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                  />
                ) : (
                  <Select
                    className="w-full h-14"
                    placeholder="กรุณาหมวดหมู่ก่อนเลือกหัวข้อ"
                    value={selectedTopic}
                    onChange={handleTopicChange}
                    disabled={!selectedCategory}
                    options={
                      topics?.map((t) => ({ label: t.topic, value: t.id })) ||
                      []
                    }
                  />
                )}
              </div>

              <div className="space-y-4">
                <label className="text-sm font-medium text-slate-700">
                  รายละเอียดเพิ่มเติม
                </label>
                <Input.TextArea
                  rows={4}
                  className="rounded-[24px]"
                  placeholder="ระบุเหตุผล..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* ส่วนที่เพิ่ม: แนบไฟล์ */}
              <div className="space-y-4">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <FileUp size={18} className="text-[#F26522]" /> แนบไฟล์ประกอบ
                  (ถ้ามี)
                </label>
                <div className="flex flex-col gap-3">
                  <label
                    className={`cursor-pointer px-6 py-4 rounded-2xl border-1 flex flex-col items-center ${
                      uploadingFiles
                        ? "bg-slate-50 border-slate-200"
                        : "border-slate-200 hover:border-[#F26522]"
                    }`}
                  >
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                      disabled={uploadingFiles}
                    />
                    <span className="text-sm text-slate-400">
                      {uploadingFiles
                        ? "กำลังอัปโหลด..."
                        : "คลิกที่นี่เพื่ออัปโหลดไฟล์"}
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {attachmentUrls.map((url, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 bg-orange-50 text-[#F26522] px-3 py-1.5 rounded-xl text-xs border border-orange-100"
                      >
                        <span>ไฟล์แนบที่ {idx + 1}</span>
                        <X
                          size={14}
                          className="cursor-pointer"
                          onClick={() =>
                            setAttachmentUrls((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- STEP 4: สรุปข้อมูล (Review) --- */}
        {currentStep === 4 && (
          <BookingReview
            advisor={selectedAdvisor}
            student={studentInfo}
            date={selectedDate}
            timeSlot={selectedSlotTime}
            categoryName={selectedCategoryName}
            topicName={selectedTopicName}
            description={description}
            attachmentUrls={attachmentUrls}
          />
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center mt-auto pt-10 border-t border-slate-100">
          {currentStep > 1 ? (
            <button
              onClick={() => setCurrentStep((p) => p - 1)}
              className="px-6 py-2.5 rounded-full border border-slate-200 text-slate-600 flex items-center gap-2"
            >
              <ChevronLeft size={20} /> ย้อนกลับ
            </button>
          ) : (
            <div />
          )}

<button
  disabled={
    (currentStep === 1 && (!selectedAdvisor || !selectedAdvisor.is_active)) ||
    (currentStep === 2 && !selectedSlotTime) ||
    // ถ้าเป็นหมวดหมู่อื่นๆ ให้เช็ค customTopic ถ้าหมวดปกติให้เช็ค selectedTopic
    (currentStep === 3 && (isOtherCategory ? !customTopic.trim() : !selectedTopic)) ||
    isSubmitting
  }
  onClick={() =>
    currentStep === 4
      ? handleConfirmBooking()
      : setCurrentStep((p) => p + 1)
  }
  className={`px-5 py-2.5 rounded-full font-normal flex items-center gap-2 transition-all shadow-lg ${
    (currentStep === 1 && selectedAdvisor && selectedAdvisor.is_active) ||
    (currentStep === 2 && selectedSlotTime) ||
    (currentStep === 3 && (isOtherCategory ? customTopic.trim() : selectedTopic)) || // เพิ่มเงื่อนไขตรงนี้
    currentStep === 4
      ? "bg-[#F26522] text-white shadow-orange-100"
      : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
  }`}
>
            {currentStep === 4
              ? isSubmitting
                ? "กำลังบันทึก..."
                : "ยืนยันและบันทึกข้อมูล"
              : "ขั้นตอนถัดไป"}
  <ChevronRight size={20} />
</button>
        </div>
      </div>
    </div>
  );
} 
