"use client";

import { useState, useEffect, useMemo } from 'react';
import { Button, Modal, Form, Input, Select, TimePicker, message, Popconfirm, Spin } from 'antd';
import { PlusOutlined, DeleteOutlined, LoadingOutlined, CalendarOutlined, LeftOutlined, RightOutlined , StopOutlined ,ScheduleOutlined, FilterOutlined, CopyOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import "dayjs/locale/th";
import isoWeek from "dayjs/plugin/isoWeek";
import isBetween from "dayjs/plugin/isBetween";

import { ScheduleItem, AcademicEvent, CreateSchedulePayload } from '@/src/interfaces/advisornonavailability';
import { getSchedulesApi, getHolidaysApi, createScheduleApi, updateScheduleApi, deleteScheduleApi, copyScheduleApi } from '@/src/services/http/advisornonavailabilityservice';
import { getSemestersApi } from '@/src/services/http/semesterservice';

dayjs.extend(isoWeek);
dayjs.extend(isBetween);
dayjs.locale("th");

const DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];

const TYPE_COLORS = {
    lecture: { card: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-100', dot: 'bg-blue-500' },
    other: { card: 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-100', dot: 'bg-purple-500' },
};

const timeToMinutes = (timeStr: string) => {
    if (!timeStr) return 0;
    const normalized = timeStr.replace('.', ':');
    const [hours, minutes] = normalized.split(':').map(Number);
    return hours * 60 + (minutes || 0);
};

interface TimetableModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (values: any) => void;
    onDelete: (id: number) => void;
    editingItem: ScheduleItem | null;
    currentTerm: string;
    termOptions: any[];
}

const TimetableModal = ({ isOpen, onClose, onSubmit, onDelete, editingItem, currentTerm, termOptions }: TimetableModalProps) => {
    const [form] = Form.useForm();

    useEffect(() => {
        if (isOpen) {
            if (editingItem) {
                const start = dayjs(editingItem.startTime, 'HH:mm');
                const end = dayjs(editingItem.endTime, 'HH:mm');
                form.setFieldsValue({
                    term: currentTerm,
                    day: editingItem.day,
                    timeRange: [start, end],
                    courseCode: editingItem.courseCode,
                    courseName: editingItem.courseName,
                    room: editingItem.room,
                    type: editingItem.type,
                });
            } else {
                form.resetFields();
                form.setFieldsValue({ term: currentTerm, type: 'lecture' });
            }
        }
    }, [isOpen, editingItem, form, currentTerm]);

    return (
        <Modal
            title={
                <div className="flex items-center gap-3">
                    <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                    <span className="text-lg font-medium text-gray-800">
                        {editingItem && editingItem.id !== 0 ? 'แก้ไขภาระงาน' : 'เพิ่มภาระงานใหม่'}
                    </span>
                </div>
            }
            open={isOpen}
            onCancel={onClose}
            footer={null}
            centered
            width={480}
        >
            <Form form={form} layout="vertical" onFinish={onSubmit} className="mt-6" requiredMark={false}>
                <Form.Item name="term" label="ภาคการศึกษา" rules={[{ required: true }]}>
                    <Select size="middle" options={termOptions} placeholder="เลือกเทอม" />
                </Form.Item>

                <div className="grid grid-cols-2 gap-4">
                    <Form.Item name="day" label="วัน" rules={[{ required: true }]}>
                        <Select placeholder="เลือกวัน" size="middle">
                            {DAYS.map(d => <Select.Option key={d} value={d}>{d}</Select.Option>)}
                        </Select>
                    </Form.Item>
                    <Form.Item name="timeRange" label="เวลา" rules={[{ required: true }]}>
                        <TimePicker.RangePicker format="HH:00" className="w-full" size="middle" />
                    </Form.Item>
                </div>
                <Form.Item name="courseCode" label="รหัสวิชา / หัวข้อ" rules={[{ required: true }]}>
                    <Input placeholder="เช่น ENG23 101" size="middle" prefix={<CalendarOutlined className="text-gray-400" />} />
                </Form.Item>
                <Form.Item name="courseName" label="รายละเอียด" rules={[{ required: true }]}>
                    <Input placeholder="รายละเอียดงาน" size="middle" />
                </Form.Item>
                <div className="grid grid-cols-2 gap-4">
                    <Form.Item name="room" label="สถานที่" rules={[{ required: true }]}>
                        <Input placeholder="ระบุสถานที่" size="middle" />
                    </Form.Item>
                    <Form.Item name="type" label="ประเภท" rules={[{ required: true }]}>
                        <Select size="middle">
                            <Select.Option value="lecture">📖 มีการสอน</Select.Option>
                            <Select.Option value="other"> <ScheduleOutlined /> ธุระ</Select.Option>
                        </Select>
                    </Form.Item>
                </div>
                <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-100">
                    <div>
                        {editingItem && editingItem.id !== 0 && (
                            <Popconfirm title="ต้องการลบรายการนี้ใช่หรือไม่?" onConfirm={() => onDelete(editingItem.id)} okText="ลบ" cancelText="ยกเลิก" okButtonProps={{ danger: true }}>
                                <Button size="middle" type="primary" danger shape="round" icon={<DeleteOutlined />} >ลบรายการ</Button>
                            </Popconfirm>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <Button size="middle" onClick={onClose} className="rounded-xl">ยกเลิก</Button>
                        <Button size="middle" type="primary" htmlType="submit" className="!bg-orange-500 hover:bg-orange-600 border-none rounded-xl px-6 shadow-md shadow-orange-200">บันทึก</Button>
                    </div>
                </div>
            </Form>
        </Modal>
    );
};

export default function TimetablePage() {
    const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
    const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [rawSemesters, setRawSemesters] = useState<any[]>([]);
    const [termOptions, setTermOptions] = useState<any[]>([]);
    
    // เก็บ Semester ID (เช่น "15", "16")
    const [selectedTerm, setSelectedTerm] = useState<string>(''); 

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);

    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
    const [sourceTerm, setSourceTerm] = useState<string | null>(null);

    const [messageApi, contextHolder] = message.useMessage();

    const [currentDate, setCurrentDate] = useState(() => dayjs());

    const weekDates = useMemo(() => {
        const startOfWeek = currentDate.startOf('isoWeek');
        return DAYS.map((_, index) => startOfWeek.add(index, 'day'));
    }, [currentDate]);

    // ✅ Helper: ดึงเลขเทอม (1,2,3) จาก Semester ID
    const getTermNumberFromID = (id: string | number) => {
        const sem = rawSemesters.find(s => String(s.ID) === String(id));
        return sem ? sem.term : 1;
    };

    // ✅ Helper: ดึงปีการศึกษาจาก Semester ID
    const getYearFromID = (id: string | number) => {
        const sem = rawSemesters.find(s => String(s.ID) === String(id));
        return sem ? sem.academic_year : ""; 
    };

    const fetchSemesters = async () => {
        try {
            const data = await getSemestersApi();
            setRawSemesters(data);
            
            // ✅ แก้ ID ตัวใหญ่
            const options = data.map((s: any) => ({
                label: `ภาคการศึกษาที่ ${s.term}/${s.academic_year}`,
                value: String(s.ID), 
            }));
            setTermOptions(options);

            if (!selectedTerm && data.length > 0) {
                const current = data.find((s: any) => s.is_current) || data[0];
                // ✅ แก้ ID ตัวใหญ่ และลบ .id ตัวเล็กออก
                const currentID = String(current.ID); 
                setSelectedTerm(currentID);
                if (current.start_date) {
                    const startDate = dayjs(current.start_date);
                    if (startDate.isValid()) {
                        setCurrentDate(startDate);
                    }
                }
            }
        } catch (error) {
            console.error("Failed to fetch semesters", error);
        }
    };

    const handleTermChange = (val: string) => {
        setSelectedTerm(val);
        const targetSemester = rawSemesters.find(s => String(s.ID) === val);
        if (targetSemester && targetSemester.start_date) {
            const start = dayjs(targetSemester.start_date);
            if (start.isValid()) {
                setCurrentDate(start);
            }
        }
    };

    useEffect(() => {
        fetchSemesters();
    }, []);

    const filteredSchedules = useMemo(() => {
        if (!selectedTerm) return [];
        
        const termNum = getTermNumberFromID(selectedTerm);
        const yearStr = getYearFromID(selectedTerm);

        return schedules.filter(s => {
            if(!s.academicYear) {
                 return String(s.term) === String(termNum) && s.academicYear === yearStr;
            }
            return String(s.term) === String(termNum) && String(s.academicYear) === String(yearStr);
        });
    }, [schedules, selectedTerm, rawSemesters]);

    const timeSlots = useMemo(() => {
        let minHour = 8;
        let maxHour = 17;
        if (filteredSchedules.length > 0) {
            filteredSchedules.forEach(s => {
                const sMin = timeToMinutes(s.startTime);
                const eMin = timeToMinutes(s.endTime);
                const sHour = Math.floor(sMin / 60);
                const eHour = Math.ceil(eMin / 60);
                if (sHour < minHour) minHour = sHour;
                if (eHour > maxHour) maxHour = eHour;
            });
        }
        if (maxHour <= minHour) maxHour = minHour + 9;
        if (maxHour < 17) maxHour = 17;

        const slots = [];
        for (let h = minHour; h < maxHour; h++) {
            const start = `${h.toString().padStart(2, '0')}:00`;
            const end = `${(h + 1).toString().padStart(2, '0')}:00`;
            slots.push(`${start}-${end}`);
        }
        return slots;
    }, [filteredSchedules]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const schedData = await getSchedulesApi();
            setSchedules(schedData);

            const startYear = weekDates[0].year();
            const endYear = weekDates[weekDates.length - 1].year();
            const yearsToFetch = startYear === endYear ? [startYear] : [startYear, endYear];
            
            const eventsPromises = yearsToFetch.map(y => getHolidaysApi(y));
            const eventsRes = await Promise.all(eventsPromises);
            
            const allEvents = eventsRes.flat().map((item: any) => ({
                id: item.id,
                title: item.localName || item.event_name || item.name || "วันหยุด",
                type: (item.types && item.types[0]) ? item.types[0] : (item.event_type || 'holiday'),
                startDate: item.start_date,
                endDate: item.end_date,
                startTime: item.start_time || "00:00", 
                endTime: item.end_time || "23:59"
            }));
            
            const uniqueEvents = Array.from(new Map(allEvents.map((item: any) => [item.id, item])).values()) as AcademicEvent[];
            setAcademicEvents(uniqueEvents);

        } catch (error) {
            console.error(error);
            messageApi.error("ไม่สามารถโหลดข้อมูลได้");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [currentDate]);

    // ✅ แก้ตัวแดง: เพิ่ม isRecurring: true
    const handleAddNew = (day?: string, timeSlot?: string) => {
        setEditingItem(null);
        if (day && timeSlot) {
             const [startStr] = timeSlot.split('-');
             const normalizedStart = startStr.replace('.', ':');
             const startTime = normalizedStart; 
             const endTime = dayjs(normalizedStart, 'HH:mm').add(1, 'hour').format('HH:mm');
             
             setEditingItem({
                 id: 0, 
                 day, 
                 startTime, 
                 endTime, 
                 courseCode: '', courseName: '', room: '', type: 'lecture',
                 term: selectedTerm,
                 academicYear: '',
                 isRecurring: true // ✅ ใส่บรรทัดนี้เพื่อแก้ Error
             });
        }
        setIsModalOpen(true);
    };

    const handleEdit = (item: ScheduleItem) => {
        setEditingItem(item);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteScheduleApi(id);
            messageApi.success('ลบภาระงานสำเร็จ');
            setSchedules(schedules.filter(s => s.id !== id));
            setIsModalOpen(false);
        } catch (error: any) {
            messageApi.error(error.message);
        }
    };

    const checkTimeOverlap = (day: string, startStr: string, endStr: string, currentId?: number, term?: string) => {
        const newStart = timeToMinutes(startStr);
        const newEnd = timeToMinutes(endStr);
        const dayIndex = DAYS.indexOf(day);
        let targetDateStr = '';
        if (dayIndex !== -1 && weekDates[dayIndex]) {
            targetDateStr = weekDates[dayIndex].format('YYYY-MM-DD');
        }

        return filteredSchedules.some(item => {
            if (currentId && item.id === currentId) return false;
            
            if (item.day !== day) return false;
            if (item.isRecurring === false) {
                if (item.date !== targetDateStr) return false;
            } 
            const itemStart = timeToMinutes(item.startTime);
            const itemEnd = timeToMinutes(item.endTime);
            return newStart < itemEnd && newEnd > itemStart;
        });
    };

    const handleSubmit = async (values: any) => {
        const startTimeStr = values.timeRange[0].format('HH:mm');
        const endTimeStr = values.timeRange[1].format('HH:mm');

        if (checkTimeOverlap(values.day, startTimeStr, endTimeStr, editingItem?.id || undefined, values.term)) {
            messageApi.warning({
                content: 'ไม่สามารถบันทึกได้: ช่วงเวลานี้มีการลงตารางไว้แล้วในเทอมเดียวกัน',
                style: { marginTop: '10vh' },
            });
            return;
        }

        const dayIndex = DAYS.indexOf(values.day);
        let targetDateStr = values.day; 
        if (dayIndex !== -1 && weekDates[dayIndex]) {
            targetDateStr = weekDates[dayIndex].format('YYYY-MM-DD');
        }

        // ✅ แปลงเทอมเป็น Int เพื่อป้องกัน 400 Bad Request
        const termNumber = parseInt(String(getTermNumberFromID(values.term)));
        const yearStr = getYearFromID(values.term); 

        const payload: CreateSchedulePayload = {
            day: targetDateStr, 
            start_time: startTimeStr,
            end_time: endTimeStr,
            course_code: values.courseCode,
            course_name: values.courseName,
            room: values.room,
            type: values.type,
            term: termNumber, // ส่งเป็นตัวเลข
            academic_year: yearStr, 
        };

        try {
            if (editingItem && editingItem.id !== 0) {
                await updateScheduleApi(editingItem.id, payload);
                messageApi.success('แก้ไขภาระงานสำเร็จ');
            } else {
                await createScheduleApi(payload);
                messageApi.success('สร้างภาระงานสำเร็จ');
            }
            fetchData(); 
            setIsModalOpen(false);
            setEditingItem(null);
        } catch (error: any) {
            messageApi.error(error.message);
        }
    };

    // ✅ แก้ไข: แปลงเทอมเป็น parseInt ก่อนส่งไป API เพื่อแก้ 400 Bad Request
    const handleCopySchedule = async () => {
        if (!sourceTerm || !selectedTerm) {
            messageApi.warning("กรุณาเลือกเทอมต้นทาง");
            return;
        }
        
        try {
            setIsLoading(true);
            
            // แปลงค่าจาก string ("1") เป็น int (1)
            const fromTermNum = parseInt(String(getTermNumberFromID(sourceTerm)));
            const fromYear = getYearFromID(sourceTerm);

            const toTermNum = parseInt(String(getTermNumberFromID(selectedTerm)));
            const toYear = getYearFromID(selectedTerm);

            await copyScheduleApi(fromTermNum, fromYear, toTermNum, toYear);
            messageApi.success('นำเข้าข้อมูลเรียบร้อยแล้ว');
            setIsCopyModalOpen(false);
            fetchData(); 
        } catch (error: any) {
            messageApi.error(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const calculateRowSpan = (schedule: ScheduleItem, currentTimeSlot: string) => {
        const [slotStartStr, slotEndStr] = currentTimeSlot.split('-');
        const slotStart = timeToMinutes(slotStartStr);
        const slotEnd = timeToMinutes(slotEndStr);
        const slotDuration = slotEnd - slotStart; 
        const itemStart = timeToMinutes(schedule.startTime);
        const itemEnd = timeToMinutes(schedule.endTime);
        const effectiveStart = Math.max(itemStart, slotStart);
        const durationMinutes = itemEnd - effectiveStart;
        const span = Math.ceil(durationMinutes / slotDuration);
        return span > 0 ? span : 1;
    };

    const getDailyEvents = (date: dayjs.Dayjs) => {
        return academicEvents.filter(e => {
            const type = (e.type || '').toLowerCase();
            const allowedTypes = ['holiday', 'public holiday', 'exam', 'activity'];
            if (!allowedTypes.some(t => type.includes(t))) return false;
            return date.isBetween(dayjs(e.startDate), dayjs(e.endDate), 'day', '[]');
        });
    };

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col overflow-hidden font-sans w-full min-w-0">
            {contextHolder}

            <div className="flex items-center justify-between pb-4 shrink-0 gap-4">
                
                <div className="flex items-center bg-white border border-gray-200 rounded-xl px-2 py-1 shadow-sm">
                    <Button type="text" icon={<LeftOutlined className="text-xs" />} size="small" onClick={() => setCurrentDate(currentDate.add(-1, 'week'))} />
                    <span className="mx-3 text-sm font-medium text-gray-600 min-w-[140px] text-center">
                        {weekDates[0].format('D MMM')} - {weekDates[weekDates.length - 1].format('D MMM YYYY')}
                    </span>
                    <Button type="text" icon={<RightOutlined className="text-xs" />} size="small" onClick={() => setCurrentDate(currentDate.add(1, 'week'))} />
                </div>

                <div className="flex items-center gap-2">
                     <span className="text-gray-500 text-sm font-medium"><FilterOutlined /> แสดงผล:</span>
                     <Select
                        value={selectedTerm}
                        onChange={(val) => handleTermChange(val)}
                        options={termOptions}
                        className="min-w-[220px]"
                        variant="filled"
                        style={{ borderRadius: '0.75rem' }}
                        placeholder="กำลังโหลดข้อมูล..."
                        loading={termOptions.length === 0}
                     />
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex gap-3 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                        {Object.entries(TYPE_COLORS).map(([type, colors]) => (
                            <div key={type} className="flex items-center gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${colors.dot}`}></div>
                                <span className="text-xs text-gray-500 capitalize">{type === 'lecture' ? 'มีการสอน' : 'ธุระ'}</span>
                            </div>
                        ))}
                    </div>
                    
                    <Button 
                        icon={<CopyOutlined />} 
                        onClick={() => setIsCopyModalOpen(true)}
                        className="!rounded-xl border-orange-200 text-orange-600 hover:text-orange-700 hover:border-orange-300 hover:bg-orange-50"
                    >
                        นำเข้าจากเทอมอื่น
                    </Button>

                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => handleAddNew()}
                        className="!bg-gradient-to-r from-orange-500 to-orange-600 border-none shadow-md hover:shadow-lg transition-all h-10 px-5 rounded-xl font-medium"
                    >
                        เพิ่มภาระงาน
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                    <Spin indicator={<LoadingOutlined style={{ fontSize: 48, color: '#f26522' }} spin />} />
                </div>
            ) : (
                <div className="flex-1 overflow-hidden pt-2 relative">
                    <div className="absolute inset-0 pt-2 overflow-auto custom-scrollbar">
                        <div className="overflow-hidden relative min-w-max">
                            <table className="w-full border-collapse">
                                <thead className="sticky top-0 z-40 bg-white shadow-sm">
                                    <tr>
                                        <th className="sticky left-0 top-0 z-50 bg-white p-3 text-center font-medium text-gray-700 min-w-[80px] text-sm">วัน / เวลา</th>
                                        {timeSlots.map(slot => (
                                            <th key={slot} className="bg-gray-50/80 backdrop-blur-sm p-3 text-center font-medium text-gray-600 min-w-[120px] text-xs whitespace-nowrap">
                                                {slot}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {DAYS.map((day, dayIndex) => {
                                        const currentDayDate = weekDates[dayIndex];
                                        const currentDayStr = currentDayDate.format('YYYY-MM-DD');
                                        const dailyEvents = getDailyEvents(currentDayDate);

                                        // ✅ แก้ไข: ใช้ s.ID (ตัวใหญ่) เพราะเราเก็บ ID ใน selectedTerm
                                        const currentSemesterData = rawSemesters.find(s => String(s.ID) === selectedTerm);
                                        
                                        let isOutOfTerm = false;
                                        if (currentSemesterData && currentSemesterData.start_date && currentSemesterData.end_date) {
                                            const start = dayjs(currentSemesterData.start_date);
                                            const end = dayjs(currentSemesterData.end_date);
                                            isOutOfTerm = !currentDayDate.isBetween(start, end, 'day', '[]');
                                        }

                                        const isFullDayHoliday = dailyEvents.some(e => e.type === 'holiday' || e.type === 'Public Holiday');
                                        const partialEvents = dailyEvents.filter(e => e.type !== 'holiday' && e.type !== 'Public Holiday');

                                        return (
                                            <tr key={day}>
                                                <td className="sticky left-0 z-30 bg-white font-medium text-gray-700 p-3 text-center text-sm border-r border-gray-100">
                                                    <div className="flex flex-col">
                                                        <span>{day}</span>
                                                        <span className={`text-[10px] font-normal mt-0.5 ${isFullDayHoliday ? 'text-red-500 font-medium' : isOutOfTerm ? 'text-gray-400' : 'text-gray-500'}`}>
                                                            {currentDayDate.format('D MMM')}
                                                        </span>
                                                        {isFullDayHoliday && <span className="text-[9px] text-red-400 mt-1">หยุด</span>}
                                                        {!isFullDayHoliday && isOutOfTerm && <span className="text-[9px] text-gray-400 mt-1">นอกเทอม</span>}
                                                    </div>
                                                </td>
                                                {timeSlots.map(timeSlot => {
                                                    const [slotStartStr, slotEndStr] = timeSlot.split('-');
                                                    const slotStart = timeToMinutes(slotStartStr);
                                                    const slotEnd = timeToMinutes(slotEndStr);

                                                    const overlapEvent = partialEvents.find(ev => {
                                                        const evStart = timeToMinutes(ev.startTime);
                                                        const evEnd = timeToMinutes(ev.endTime);
                                                        return evStart < slotEnd && evEnd > slotStart;
                                                    });

                                                    let activeItem = filteredSchedules.find(s => {
                                                        const sStart = timeToMinutes(s.startTime);
                                                        const sEnd = timeToMinutes(s.endTime);
                                                        const isTimeOverlap = sStart <= slotStart && sEnd > slotStart;
                                                        if (!isTimeOverlap) return false;
                                                        if (s.isRecurring) return s.day === day;
                                                        return s.date === currentDayStr;
                                                    });

                                                    if (activeItem && (isFullDayHoliday || isOutOfTerm || overlapEvent)) {
                                                        activeItem = undefined;
                                                    }

                                                    if (activeItem) {
                                                        const itemStart = timeToMinutes(activeItem.startTime);
                                                        if (Math.abs(itemStart - slotStart) < 1) {
                                                            const rowSpan = calculateRowSpan(activeItem, timeSlot);
                                                            return (
                                                                <td key={`${day}-${timeSlot}`} colSpan={rowSpan} className="p-1 relative z-10 align-top min-w-[120px]">
                                                                    <div className={`h-full min-h-[100px] rounded-xl p-3 shadow-sm ${TYPE_COLORS[activeItem.type].card} cursor-pointer hover:shadow-md`}
                                                                         onClick={() => handleEdit(activeItem!)}>
                                                                        <div className="flex justify-between items-start mb-1 gap-2">
                                                                            <span className="font-semibold text-sm tracking-tight truncate">{activeItem.courseCode}</span>
                                                                            <span className="text-[10px] uppercase opacity-80 font-semibold bg-white/50 px-1.5 py-0.5 rounded text-center min-w-[40px]">{activeItem.room}</span>
                                                                        </div>
                                                                        <div className="text-xs font-medium leading-tight line-clamp-2 opacity-90">{activeItem.courseName}</div>
                                                                    </div>
                                                                </td>
                                                            );
                                                        } else return null;
                                                    }

                                                    let blockContent = null;
                                                    let blockClass = "";

                                                    if (isOutOfTerm) {
                                                        blockClass = "bg-gray-100/50 border-r border-b border-gray-100 cursor-not-allowed";
                                                        const isFirstSlot = slotStart === timeToMinutes(timeSlots[0].split('-')[0]);
                                                        if (isFirstSlot) {
                                                            blockContent = (
                                                                <div className="absolute top-2 left-2 flex items-center gap-1 opacity-40 select-none">
                                                                    <StopOutlined className="text-gray-400" />
                                                                    <span className="text-[10px] text-gray-400">ไม่อยู่ในภาคการศึกษา</span>
                                                                </div>
                                                            );
                                                        }
                                                    } 
                                                    else if (isFullDayHoliday) {
                                                        const isFirstSlot = slotStart === timeToMinutes(timeSlots[0].split('-')[0]);
                                                        blockClass = "bg-gray-100/70 border-r border-b border-white/50 cursor-not-allowed";
                                                        if (isFirstSlot) {
                                                            blockContent = (
                                                                <div className="absolute top-2 left-2 flex flex-col gap-1 z-0 pointer-events-none w-[90%]">
                                                                    {dailyEvents.map(evt => (
                                                                        <div key={evt.id} className="flex items-center gap-1.5 bg-white/60 p-1 rounded-md shadow-sm">
                                                                            <StopOutlined className="!text-red-600 text-xs" />
                                                                            <span className="text-xs font-medium text-red-500 truncate">{evt.title}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            );
                                                        }
                                                    } 
                                                    else {
                                                        if (overlapEvent) {
                                                            blockClass = "bg-orange-50/60 border-r border-b border-gray-100 cursor-not-allowed p-1";
                                                            blockContent = (
                                                                <div className="h-full min-h-[100px] w-full rounded-xl border border-orange-200/50 flex flex-col justify-center items-center text-center p-1 bg-white/40 shadow-sm">
                                                                    <div className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-lg text-[10px] font-semibold mb-1 shadow-sm">
                                                                        {overlapEvent.type === 'exam' ? 'สอบ' : 'กิจกรรม'}
                                                                    </div>
                                                                    <span className="text-[11px] font-semibold text-gray-600 leading-tight line-clamp-2">{overlapEvent.title}</span>
                                                                    <span className="text-[9px] text-gray-400 mt-1">{overlapEvent.startTime} - {overlapEvent.endTime}</span>
                                                                </div>
                                                            );
                                                        }
                                                    }

                                                    if (blockClass) {
                                                        return (
                                                            <td key={`${day}-${timeSlot}`} className={`relative min-w-[120px] ${blockClass}`}>
                                                                {!blockContent && <div className="h-full min-h-[100px] w-full"></div>}
                                                                {blockContent}
                                                            </td>
                                                        );
                                                    }

                                                    return (
                                                        <td key={`${day}-${timeSlot}`} className="p-0.5 bg-white hover:bg-gray-50 cursor-pointer transition-colors group relative min-w-[120px]" onClick={() => handleAddNew(day, timeSlot)}>
                                                            <div className="h-full min-h-[100px] w-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                                <PlusOutlined className="text-gray-300 text-sm" />
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            <TimetableModal 
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingItem(null); }}
                onSubmit={handleSubmit}
                onDelete={handleDelete}
                editingItem={editingItem}
                currentTerm={selectedTerm}
                termOptions={termOptions} 
            />

            <Modal
                title={
                    <div className="flex items-center gap-2 text-gray-700">
                        <CopyOutlined className="text-orange-500" />
                        {/* ✅ เพิ่ม font-medium ให้หัวข้อ */}
                        <span className="font-medium">นำเข้าตารางสอนจากเทอมอื่น</span>
                    </div>
                }
                open={isCopyModalOpen}
                onCancel={() => setIsCopyModalOpen(false)}
                onOk={handleCopySchedule}
                okText="ยืนยันการนำเข้า"
                cancelText="ยกเลิก"
                okButtonProps={{ className: '!bg-orange-500 hover:!bg-orange-600 border-none font-medium' }} // ✅ ปุ่มยืนยัน
                cancelButtonProps={{ className: 'font-medium' }} // ✅ ปุ่มยกเลิก
                centered
            >
                <div className="py-4">
                    {/* ✅ เพิ่ม font-medium ให้เนื้อหาหลัก */}
                    <p className="text-gray-600 mb-4 font-medium">
                        เลือกเทอมเก่าที่ต้องการคัดลอกรายวิชา (Lecture) มายัง 
                        <span className="text-orange-600 ml-1">
                                เทอมปัจจุบัน ({termOptions.find(t => t.value === selectedTerm)?.label || '...'})
                        </span>
                    </p>

                    <Form layout="vertical">
                        {/* Form Item label ปกติ Antd จะหนาอยู่แล้ว หรือจะเพิ่ม className="font-medium" ก็ได้ */}
                        <Form.Item label={<span className="font-medium">เลือกเทอมต้นทาง (Source)</span>} required>
                            <Select 
                                placeholder="เลือกเทอมเก่า..." 
                                size="large"
                                onChange={(val) => setSourceTerm(val)}
                                options={termOptions.filter(t => t.value !== selectedTerm)} 
                                className="font-medium" // ✅ dropdown
                            />
                        </Form.Item>
                    </Form>
            
                    {/* ✅ กล่อง Info ใช้ text-sm คู่กับ font-medium */}
                    <div className="bg-blue-50 border border-blue-100 text-blue-700 p-3 rounded-lg text-sm font-medium flex gap-2 items-start mt-2">
                        <div className="mt-0.5">ℹ️</div>
                        <div>
                            ระบบจะทำการคัดลอกเฉพาะ <span className="font-bold">"รายวิชาที่มีการสอน (Lecture)"</span> เท่านั้น 
                            <br/>(รายการที่เป็น "ธุระ" จะไม่ถูกคัดลอกมา)
                        </div>
                    </div>
                </div>
            </Modal>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.1); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(242, 101, 34, 0.5); }
                .ant-modal-content, .ant-input, .ant-picker, .ant-select-selector, .ant-btn { font-family: 'Prompt', 'Kanit', sans-serif !important; border-radius: 0.75rem !important; }
                .ant-modal-content { border-radius: 1.5rem !important; overflow: hidden; }
            `}</style>
        </div>
    );
}