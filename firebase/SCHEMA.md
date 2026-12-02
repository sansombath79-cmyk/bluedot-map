# Firebase Realtime Database (RTDB) Schema — Blue Dot EV

เอกสารนี้อธิบายโครงสร้างข้อมูล (Schema) และ Security Rules ใน `firebase/database.rules.json` สำหรับระบบแผนที่สถานีชาร์จ Multi-Network และระบบรายงานสถานะสถานีแบบ Real-time โดยชุมชนผู้ใช้งาน (Community Station Status)

---

## 1. `/locations/$locationId`

เก็บข้อมูลหลักของสถานีชาร์จ (`station`) และคลังสินค้า/จุดจอด (`warehouse`)

### โครงสร้างข้อมูล (`StationLocation`)

| Field | Type | Required | Description / Validation |
|---|---|---|---|
| `id` | `string` | Yes | รหัสอ้างอิงเฉพาะของจุด (sanitized `a-zA-Z0-9_-`, สูงสุด 64 ตัวอักษร) |
| `type` | `'station' \| 'warehouse'` | Yes | ประเภทตำแหน่ง |
| `truckReady` | `boolean` | Yes | รองรับรถบรรทุกไฟฟ้า (E-Truck) หรือไม่ |
| `name` | `string` | Yes | ชื่อสถานีหรือคลังสินค้า (สูงสุด 100 ตัวอักษร) |
| `lat` | `number` | Yes | ละติจูด (`-90` ถึง `90`) |
| `lng` | `number` | Yes | ลองจิจูด (`-180` ถึง `180`) |
| `power` | `string` | Yes | กำลังไฟสูงสุด เช่น `'240 kW'` (สูงสุด 40 ตัวอักษร) |
| `connector` | `string` | Yes | หัวชาร์จที่รองรับ เช่น `'GB/T + CCS2'` (สูงสุด 50 ตัวอักษร) |
| `note` | `string` | No | หมายเหตุเพิ่มเติม (สูงสุด 150 ตัวอักษร) |
| `network` | `string` | No | ชื่อเครือข่ายผู้ให้บริการ เช่น `'Blue Dot'`, `'PTT EV'`, `'Lao EV'`, `'Other'` (ค่าเริ่มต้น `'Blue Dot'`, สูงสุด 40 ตัวอักษร) |

### Security Rules (`/locations`)
- **`.read`**: `true` (ผู้ใช้งานทุกคนสามารถอ่านรายการสถานีได้)
- **`.write`**: `auth != null && auth.token.admin === true` (เฉพาะ Admin ที่มี custom claim `admin: true` เท่านั้นที่เพิ่ม/แก้ไข/ลบข้อมูลสถานีได้)
- **`.validate`**: ตรวจสอบ `name`, `lat`, `lng`, `type` (`'station'` หรือ `'warehouse'`) และหากมี `network` ต้องเป็น `string` ความยาวไม่เกิน 40 ตัวอักษร

---

## 2. `/stationStatus/$stationId`

เก็บสถานะการใช้งานล่าสุดของแต่ละสถานีแบบ Real-time จากการรายงานของผู้ขับขี่ (Community Reporting) แยก Path ออกจาก `/locations` เพื่อให้ผู้ใช้งานทั่วไปรายงานสถานะได้โดยไม่ต้องมีสิทธิ์ Admin

### โครงสร้างข้อมูล (`StationLiveStatus`)

| Field | Type | Required | Description / Validation |
|---|---|---|---|
| `status` | `'available' \| 'charging' \| 'offline'` | Yes | สถานะหัวชาร์จล่าสุด (`unknown` ใช้เฉพาะฝั่ง Client เมื่อยังไม่มีรายงาน) |
| `updatedAt` | `number` | Yes | เวลาที่รายงานล่าสุด (Unix timestamp in milliseconds) |
| `note` | `string` | No | ข้อความสั้นจากผู้รายงาน เช่น `'2/4 bays free'` (สูงสุด 120 ตัวอักษร) |
| `reportCount` | `number` | No | จำนวนครั้งที่มีการรายงานสะสม (`>= 0`) |

### Security Rules (`/stationStatus/$stationId`)
- **`.read`**: `true` (ทุกคนสามารถดูสถานะล่าสุดของสถานีได้)
- **`.write`**: `auth != null` (ผู้ใช้ที่ผ่านการยืนยันตัวตนแล้วสามารถอัปเดตสถานะสถานีได้)
- **`.validate`**:
  - ต้องมี `status` และ `updatedAt`
  - `status` ต้องเป็น `'available'`, `'charging'` หรือ `'offline'` เท่านั้น
  - `updatedAt` ต้องเป็น `number`
  - `note` (ถ้ามี) ต้องเป็น `string` ความยาวไม่เกิน `120` ตัวอักษร
  - `reportCount` (ถ้ามี) ต้องเป็น `number` และมีค่า `>= 0`

---

## 3. Multi-Network Options & Offline Fallback

- **`NETWORK_OPTIONS`**: `['All', 'Blue Dot', 'PTT EV', 'Lao EV', 'Other']`
- **Offline / Unauthenticated Fallback**:
  - Client ใช้ `subscribeStationStatuses()` ร่วมกับ `Preferences` (`localStorage` บน Web) เพื่อแสดงสถานะล่าสุดทันทีแม้ไม่มีอินเทอร์เน็ต
  - เมื่อเรียก `reportStationStatus(stationId, status, note)` ในโหมด Offline หรือยังไม่ Sign-in ระบบจะบันทึกสถานะลง Local Cache และอัปเดต UI Subscribers ทันที เพื่อให้ผู้ใช้งานและผู้ทดสอบได้รับ Instant Feedback
