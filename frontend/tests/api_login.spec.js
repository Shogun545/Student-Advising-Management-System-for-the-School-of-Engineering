const { test, expect } = require('@playwright/test');

test.describe('ระบบหลังบ้าน - ทดสอบ API Login ตรง ๆ', () => {

  test('ควรตอบกลับมาเป็น 200 OK และมีสิทธิ์ถูกต้อง (Positive Case)', async ({ request }) => {
    // 1. สั่งบอทยิง HTTP POST พร้อมข้อมูลคีย์ที่ตรงกับ Struct ของภาษา Go เป๊ะ ๆ
    const response = await request.post('http://localhost:8080/api/auth/login', {
      data: {
        sut_id: 'A6608019', // แก้คีย์เป็น sut_id ตามที่เจอในโค้ด Go
        password: 'admin'
      }
    });

    // แกะข้อมูล JSON ออกมาดูข้อความจริง
    const responseBody = await response.json();
    console.log('ดูหลังบ้านตอบกลับมาว่าอะไร: ', responseBody);

    // 2. ตรวจสถานะ (ต้องได้ 200 OK แล้วเพราะคีย์ตรงล็อก)
    expect(response.status()).toBe(200);

    // 3. เช็กว่าหลังบ้านส่ง token หรือฟิลด์สำคัญกลับมาไหม
    // (ถ้าบอทหาคำว่า token ไม่เจอ ให้ส่องที่หน้าจอ Terminal ว่า Go พ่นชื่อคีย์อะไรออกมา แล้วแก้คำในเครื่องหมายคำพูดครับ)
    expect(responseBody).toHaveProperty('token');
  });

  test('ควรตอบกลับมาเป็น 404 หรือ 401 เมื่อรหัสผ่านผิด (Negative Case)', async ({ request }) => {
    const response = await request.post('http://localhost:8080/api/auth/login', {
      data: {
        sut_id: 'A6608019',
        password: 'wrong_password'
      }
    });

    // หลังบ้านต้องฉลาดพอที่จะปฏิเสธ (สถานะต้องไม่ใช่ 200)
    expect(response.status()).not.toBe(200);
  });
});