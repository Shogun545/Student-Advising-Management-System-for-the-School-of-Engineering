describe("ระบบนัดหมายอาจารย์ - ทดสอบการเข้าสู่ระบบ (Login)", () => {
  // สั่งให้บอทเปิดหน้าเว็บก่อนเริ่มรันแต่ละเคส
  beforeEach(() => {
    // เปิดไปที่หน้า Login (localhost:3000/login)
    cy.visit("http://localhost:3000/login");
  });
  it("ควรเข้าสู่ระบบสำเร็จ เมื่อกรอกข้อมูลถูกต้อง (Positive Case)", () => {
    // เปลี่ยนมาค้นหาจาก placeholder คำว่า "Username" ตรง ๆ
    cy.get('input[placeholder*="Username"]').type("A6608019");

    // ค้นหาช่องรหัสผ่านจาก placeholder คำว่า "Password"
    cy.get('input[placeholder*="Password"]').type("admin");

    // คลิกปุ่ม "เข้าสู่ระบบ"
    cy.contains("button", "เข้าสู่ระบบ").click();

    // ตรวจคำตอบ (เปลี่ยนหน้าสำเร็จ)
    cy.url().should('include', '/admin/manageuser')
  });

  it("ควรแจ้งเตือนข้อผิดพลาด เมื่อไม่กรอกรหัสผ่าน (Negative Case)", () => {
    // กรอกแค่ Username
    cy.get('input[placeholder*="Username"]').type("T6608019");

    // กดปุ่มเข้าสู่ระบบทันที
    cy.contains("button", "เข้าสู่ระบบ").click();

    // เช็กว่ายังอยู่ที่เดิม
    cy.url().should("include", "/login");
  });

  it("ควรแจ้งเตือนข้อผิดพลาด เมื่อกรอกข้อมูลไม่ถูกต้อง (Negative Case)", () => {
    // กรอกข้อมูลผิด (Username ผิด)
    cy.get('input[placeholder*="Username"]').type("T6608019");
    cy.get('input[placeholder*="Password"]').type("admin");

    // คลิกปุ่ม "เข้าสู่ระบบ"
    cy.contains("button", "เข้าสู่ระบบ").click();

    // เช็กว่ายังอยู่ที่เดิม
    cy.url().should("include", "/login");
  });
});
