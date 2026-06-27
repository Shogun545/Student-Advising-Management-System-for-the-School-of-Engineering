// export interface Holiday {
//   date: string;
//   localName: string;
//   name: string;
//   countryCode: string;
//   types: string[];
//   // field อื่นๆ ที่อาจจะไม่ได้ใช้แล้วสามารถตัดออกหรือทำให้เป็น optional ได้
//   fixed?: boolean;
//   global?: boolean;
//   counties?: string[] | null;
//   launchYear?: number | null;
// }

export interface Holiday {
  id?: string | number;
  date: string;       // YYYY-MM-DD
  start_date?: string;
  end_date?: string;
  localName: string;  // หรือ name / event_name ตามที่ backend ส่งมา
  name?: string;
  types?: string[];   // เช่น ["Public Holiday"]
}