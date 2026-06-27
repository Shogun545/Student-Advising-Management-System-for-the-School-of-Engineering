const { test, expect } = require('@playwright/test');

test.describe('ระบบนัดหมายอาจารย์ - ทดสอบด้วย Playwright', () => {

  // สั่งให้เปิดหน้าเว็บก่อนเริ่มรันแต่ละเคส
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000/login');
  });

  test('ควรเข้าสู่ระบบสำเร็จ เมื่อกรอกข้อมูล Admin Correct (Positive Case)', async ({ page }) => {
    // 1. ค้นหาช่อง Username จาก placeholder แล้วพิมพ์รหัสลงไป
    await page.locator('input[placeholder*="Username"]').fill('A6608019');

    // 2. ค้นหาช่อง Password จาก placeholder แล้วพิมพ์รหัสผ่าน
    await page.locator('input[placeholder*="Password"]').fill('admin');

    // 3. คลิกปุ่ม "เข้าสู่ระบบ"
    await page.locator('button:has-text("เข้าสู่ระบบ")').click();

    // 4. ตรวจคำตอบ (เช็กว่า URL เปลี่ยนไปหน้าของ Admin ไหม)
    await expect(page).toHaveURL(/.*admin\/manageuser/);
  });

  test('ควรแจ้งเตือนข้อผิดพลาด เมื่อไม่กรอกรหัสผ่าน (Negative Case)', async ({ page }) => {
    // กรอกแค่ Username
    await page.locator('input[placeholder*="Username"]').fill('T6608019');

    // กดปุ่มเข้าสู่ระบบทันที
    await page.locator('button:has-text("เข้าสู่ระบบ")').click();

    // เช็กว่า URL ยังคงอยู่ที่หน้าเดิม (/login)
    await expect(page).toHaveURL(/.*login/);
  });
});