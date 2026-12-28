/**
 * Source of truth generated directly from the uploaded Excel report:
 * "First and Last Record Details Report From 01/11/2026 to 30/11/2026"
 * Report Prepared on: 01/12/2026 at 11:41
 *
 * Columns: EmpID | EmpName | Department | Type | Date (DD/MM/YYYY) | First | Last | Location
 * Total rows: 162 punch records across 9 employees.
 */

export const REPORT_METADATA = {
  title: "First and Last Record Details Report From 01/11/2026 to 30/11/2026",
  preparedOn: "01/12/2026 at 11:41",
  fromDate: "2026-11-01",
  toDate: "2026-11-30",
  year: 2026,
  monthIndex: 10, // November (0-indexed)
  defaultAnchorDate: "2026-11-23", // Mon Nov 23 – Sun Nov 29, 2026
  defaultEmployeeId: "00014892", // Krishna Chaitanya
};

export const STORAGE_KEYS = {
  EMPLOYEES: "workora_punch_employees_v2",
  RECORDS: "workora_punch_records_v2",
  TIMER: "workora_punch_timer_v2",
};

/**
 * Raw rows from sheet "40" (rows 6–167 verbatim).
 */
export const RAW_PUNCH_RECORDS = [
  // 00012624 — Lalitha Sruthi - Costaff (21 rows)
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:35:59", last: "18:17:20", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:34:54", last: "18:13:03", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:58:41", last: "18:17:13", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "11:53:23", last: "18:14:59", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:34:22", last: "17:14:12", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "10:00:51", last: "18:16:26", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:07:10", last: "18:19:01", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "11:13:00", last: "18:20:57", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:13:29", last: "18:14:45", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:02:26", last: "18:24:12", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "08:52:09", last: "16:51:40", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:41:29", last: "18:19:08", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:47:24", last: "17:07:39", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:22:55", last: "18:17:30", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "20/11/2026", first: "09:40:32", last: "18:18:44", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "21/11/2026", first: "09:14:41", last: "18:10:14", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "09:34:54", last: "18:12:44", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:29:09", last: "18:45:37", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:12:54", last: "18:31:40", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "27/11/2026", first: "09:00:41", last: "18:14:52", location: "" },
  { empId: "00012624", empName: "Lalitha Sruthi - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:24:12", last: "18:17:26", location: "" },

  // 00014892 — Krishna Chaitanya - Costaff (21 rows)
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:08:49", last: "18:31:48", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:09:29", last: "18:31:39", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:08:26", last: "18:32:23", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:08:38", last: "18:43:27", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:08:17", last: "18:20:00", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "09:06:44", last: "19:12:38", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:09:15", last: "18:48:13", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "09:06:54", last: "18:40:24", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:07:06", last: "18:43:57", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:06:57", last: "18:52:33", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:12:44", last: "16:26:51", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:07:56", last: "18:29:30", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:07:33", last: "18:40:03", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "20/11/2026", first: "09:07:00", last: "18:37:54", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "21/11/2026", first: "09:06:28", last: "18:45:56", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "09:07:31", last: "18:56:34", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "09:18:38", last: "18:32:25", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:07:28", last: "18:35:06", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:07:46", last: "18:52:24", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "27/11/2026", first: "09:06:52", last: "17:34:18", location: "" },
  { empId: "00014892", empName: "Krishna Chaitanya - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:09:45", last: "18:38:07", location: "" },

  // 00023366 — Costaff Global Private Limited (10 rows)
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "10:01:50", last: "14:04:25", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:10:34", last: "14:12:21", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:12:38", last: "14:10:21", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "08:43:31", last: "13:49:39", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "08:53:47", last: "14:08:44", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:24:30", last: "19:00:10", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:07:29", last: "15:36:24", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:23:59", last: "15:38:36", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:02:13", last: "14:29:03", location: "" },
  { empId: "00023366", empName: "Costaff Global Private Limited", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:55:13", last: "18:41:53", location: "" },

  // 00029675 — Prabhakar Sreeram Naidu - Costaff (16 rows)
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "08:20:21", last: "15:24:48", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "08:25:57", last: "15:30:13", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "08:27:26", last: "15:35:05", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "08:25:00", last: "15:28:00", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "08:20:52", last: "15:20:34", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "08:22:18", last: "15:28:30", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "08:23:47", last: "15:23:23", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "08:32:19", last: "16:51:52", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "08:36:24", last: "15:31:50", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "08:35:41", last: "15:46:43", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "08:36:48", last: "15:31:25", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "11:54:38", last: "17:36:51", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "08:34:08", last: "17:19:50", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "08:33:55", last: "15:37:45", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "08:24:46", last: "15:26:18", location: "" },
  { empId: "00029675", empName: "Prabhakar Sreeram Naidu - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "08:32:01", last: "13:53:21", location: "" },

  // 00031223 — Sai Teja Galla - Costaff (19 rows)
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:11:52", last: "18:30:54", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:41:39", last: "18:31:04", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:12:27", last: "18:41:03", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:01:50", last: "18:17:39", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "09:13:24", last: "18:43:18", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:13:31", last: "18:43:55", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:04:31", last: "18:52:40", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:16:45", last: "16:51:20", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:13:08", last: "18:30:30", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:15:55", last: "18:32:02", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:13:35", last: "18:35:36", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:15:50", last: "18:40:11", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "20/11/2026", first: "09:14:01", last: "18:32:49", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "21/11/2026", first: "09:13:46", last: "18:15:14", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "09:24:26", last: "18:30:46", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "09:22:27", last: "18:30:15", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:22:33", last: "18:34:17", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:22:08", last: "18:52:35", location: "" },
  { empId: "00031223", empName: "Sai Teja Galla - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:24:06", last: "18:37:55", location: "" },

  // 00033512 — Bonala Lohitha - Costaff (22 rows)
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:45:08", last: "18:31:39", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:32:52", last: "18:32:14", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:35:46", last: "18:31:11", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:29:42", last: "18:41:10", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:37:52", last: "18:17:58", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "10:05:26", last: "19:14:12", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:26:33", last: "18:28:19", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "09:32:21", last: "17:26:41", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:33:32", last: "18:43:50", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "10:07:11", last: "18:50:23", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:42:10", last: "16:51:00", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:47:14", last: "18:29:47", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:27:04", last: "18:31:49", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:25:56", last: "18:35:28", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:37:37", last: "22:46:14", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "20/11/2026", first: "00:53:07", last: "18:32:53", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "21/11/2026", first: "09:35:42", last: "17:37:18", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "09:32:17", last: "12:53:11", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:38:34", last: "22:24:32", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:41:44", last: "18:54:04", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "27/11/2026", first: "09:42:07", last: "18:30:20", location: "" },
  { empId: "00033512", empName: "Bonala Lohitha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:59:04", last: "18:37:57", location: "" },

  // 00036131 — Pallavi Raj - Costaff (21 rows)
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:28:35", last: "18:26:09", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:31:43", last: "18:30:59", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:17:17", last: "18:22:55", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:18:44", last: "18:36:02", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:23:27", last: "18:17:52", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "09:21:46", last: "18:19:56", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:20:10", last: "18:25:15", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "09:30:46", last: "18:26:20", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:22:27", last: "18:31:05", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:26:08", last: "18:48:06", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:22:02", last: "16:26:45", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:28:16", last: "18:19:23", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:35:50", last: "18:32:07", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:26:16", last: "17:38:03", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "20/11/2026", first: "09:24:13", last: "18:25:35", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "09:23:57", last: "18:16:17", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "09:22:51", last: "18:32:21", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:30:24", last: "18:35:05", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:26:41", last: "18:54:25", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "27/11/2026", first: "09:20:01", last: "18:22:22", location: "" },
  { empId: "00036131", empName: "Pallavi Raj - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "09:27:33", last: "18:37:39", location: "" },

  // 00037211 — Mohith Kumar Reddy Maramreddy - Costaff (14 rows)
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:26:52", last: "14:35:30", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:30:51", last: "15:57:39", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:40:06", last: "18:33:42", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:41:05", last: "18:43:59", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "09/11/2026", first: "09:27:16", last: "18:22:51", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:24:55", last: "18:30:34", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "11/11/2026", first: "09:35:49", last: "18:43:22", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:33:53", last: "18:43:46", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:34:34", last: "18:55:50", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:40:36", last: "16:54:15", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:33:29", last: "18:32:11", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "10:06:25", last: "18:32:05", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:30:15", last: "13:59:54", location: "" },
  { empId: "00037211", empName: "Mohith Kumar Reddy  Maramreddy - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "30/11/2026", first: "12:54:52", last: "18:38:43", location: "" },

  // 00059923 — Putturu Hemalatha - Costaff (18 rows)
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "02/11/2026", first: "09:21:50", last: "18:31:47", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "03/11/2026", first: "09:41:15", last: "18:32:11", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "04/11/2026", first: "09:14:57", last: "18:30:58", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "05/11/2026", first: "09:29:58", last: "18:42:35", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "06/11/2026", first: "09:23:35", last: "17:31:46", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "10/11/2026", first: "09:16:34", last: "18:28:31", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "12/11/2026", first: "09:22:31", last: "18:31:57", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "13/11/2026", first: "09:23:22", last: "18:48:44", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "14/11/2026", first: "09:33:21", last: "16:50:37", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "16/11/2026", first: "09:12:05", last: "18:30:41", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "17/11/2026", first: "09:27:08", last: "18:31:17", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "18/11/2026", first: "09:28:31", last: "18:35:32", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "19/11/2026", first: "09:24:18", last: "17:31:14", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "23/11/2026", first: "09:17:57", last: "18:30:33", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "24/11/2026", first: "09:29:58", last: "18:30:32", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "25/11/2026", first: "09:26:00", last: "18:33:43", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "26/11/2026", first: "09:34:26", last: "18:53:27", location: "" },
  { empId: "00059923", empName: "Putturu Hemalatha - Costaff", department: "Costaff Global Pvt Ltd", type: "Novel Clients", date: "27/11/2026", first: "09:23:59", last: "18:30:24", location: "" },
];

export function cleanEmployeeName(raw = "") {
  return String(raw)
    .replace(/\s*-\s*Costaff\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function ddmmyyyyToIso(ddmmyyyy = "") {
  const [dd, mm, yyyy] = String(ddmmyyyy).split("/");
  if (!dd || !mm || !yyyy) return ddmmyyyy;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

function hhmmssToSeconds(str = "") {
  const parts = String(str).split(":").map(Number);
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return null;
  const [h, m, s = 0] = parts;
  return h * 3600 + m * 60 + s;
}

function hhmmssToHHMM(str = "") {
  const [h = "00", m = "00"] = String(str).split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export function computePunchDuration(first, last, breakMinutes = 60, dailyCap = 8) {
  const s = hhmmssToSeconds(first);
  const e = hhmmssToSeconds(last);
  if (s === null || e === null || e <= s) {
    return { grossHours: 0, netHours: 0, regularHours: 0, overtimeHours: 0, breakMinutes: 0 };
  }
  const grossMins = (e - s) / 60;
  // For short shifts (< 5.5h), don't deduct a full 60m break
  const appliedBreak = grossMins >= 330 ? Math.max(0, Number(breakMinutes) || 0) : 0;
  const netMins = Math.max(0, grossMins - appliedBreak);
  const grossHours = Number((grossMins / 60).toFixed(2));
  const netHours = Number((netMins / 60).toFixed(2));
  const regularHours = Number(Math.min(dailyCap, netHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, netHours - dailyCap).toFixed(2));
  return { grossHours, netHours, regularHours, overtimeHours, breakMinutes: appliedBreak };
}

/**
 * Detects late arrivals, early exits, and unusual punch anomalies on a time record.
 */
export function detectPunchAnomalies(record) {
  if (!record || record.entryType === "Leave") return [];
  const firstStr = record.firstPunch || record.startTime;
  const lastStr = record.lastPunch || record.endTime;
  if (!firstStr || !lastStr || firstStr === "—" || lastStr === "—") return [];

  const firstSecs = hhmmssToSeconds(firstStr);
  const lastSecs = hhmmssToSeconds(lastStr);
  if (firstSecs === null || lastSecs === null) return [];

  const flags = [];
  const grossHours = lastSecs > firstSecs ? (lastSecs - firstSecs) / 3600 : 0;

  if (firstSecs < 6 * 3600 || grossHours > 13) {
    flags.push({
      code: "ANOMALY",
      label: "Anomaly",
      reason:
        firstSecs < 6 * 3600
          ? `Unusual early punch (${firstStr})`
          : `Extended shift (${grossHours.toFixed(1)}h gross)`,
      severity: "danger",
    });
  } else if (firstSecs > 9 * 3600 + 45 * 60) {
    const minsLate = Math.round((firstSecs - 9 * 3600) / 60);
    flags.push({
      code: "LATE",
      label: "Late",
      reason: `Arrived ${minsLate}m late (${firstStr})`,
      severity: "warn",
    });
  }

  if (lastSecs < 16 * 3600 + 30 * 60) {
    flags.push({
      code: "EARLY",
      label: "Early",
      reason: `Left early (${lastStr})`,
      severity: "warn",
    });
  }

  return flags;
}

function normalizeUploadedDate(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "number") {
    // Excel serial date (1900 epoch with leap-year offset)
    const dt = new Date(Math.round((raw - 25569) * 86400 * 1000));
    if (Number.isNaN(dt.getTime())) return "";
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("/");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  if (/^\d{1,2}-\d{1,2}-\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("-");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  return "";
}

function normalizeUploadedTime(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "number") {
    const totalSecs = Math.round((raw % 1) * 86400);
    const h = String(Math.floor(totalSecs / 3600) % 24).padStart(2, "0");
    const m = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, "0");
    const s = String(totalSecs % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }
  const s = String(raw).trim();
  const match = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}:${match[3] || "00"}`;
}

/**
 * Parses a 2D array (from SheetJS sheet_to_json({ header: 1 })) matching
 * the First & Last Record Details Report layout into Workora employees & records.
 */
export function parseUploadedPunchRows(matrix = []) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { error: "The uploaded file appears to be empty." };
  }

  let headerIdx = -1;
  let colMap = {};

  for (let i = 0; i < Math.min(matrix.length, 20); i += 1) {
    const row = Array.isArray(matrix[i]) ? matrix[i] : [];
    const normalized = row.map((c) => String(c ?? "").trim().toLowerCase());
    const empIdCol = normalized.findIndex((c) => c === "empid" || c === "employee id" || c === "emp id");
    const dateCol = normalized.findIndex((c) => c === "date" || c === "work date");
    const firstCol = normalized.findIndex((c) => c === "first" || c === "first punch" || c === "in" || c === "clock in");
    const lastCol = normalized.findIndex((c) => c === "last" || c === "last punch" || c === "out" || c === "clock out");
    if (empIdCol !== -1 && dateCol !== -1 && firstCol !== -1 && lastCol !== -1) {
      headerIdx = i;
      colMap = {
        empId: empIdCol,
        empName: normalized.findIndex((c) => c === "empname" || c === "employee name" || c === "name"),
        department: normalized.findIndex((c) => c === "department" || c === "dept"),
        date: dateCol,
        first: firstCol,
        last: lastCol,
        location: normalized.findIndex((c) => c === "location" || c === "work location"),
      };
      break;
    }
  }

  if (headerIdx === -1) {
    return {
      error: "Could not find required columns: EmpID, Date, First, and Last.",
    };
  }

  const empMap = new Map();
  const parsedRecords = [];
  const datesSeen = [];

  for (let i = headerIdx + 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    if (!Array.isArray(row) || row.every((c) => c === null || c === undefined || String(c).trim() === "")) {
      continue;
    }
    const empId = String(row[colMap.empId] ?? "").trim();
    const isoDate = normalizeUploadedDate(row[colMap.date]);
    const first = normalizeUploadedTime(row[colMap.first]);
    const last = normalizeUploadedTime(row[colMap.last]);
    if (!empId || !isoDate || !first || !last) continue;

    const rawName = colMap.empName >= 0 ? String(row[colMap.empName] ?? empId).trim() : empId;
    const dept = colMap.department >= 0 ? String(row[colMap.department] ?? "Costaff Global Pvt Ltd").trim() : "Costaff Global Pvt Ltd";
    const loc = colMap.location >= 0 ? String(row[colMap.location] ?? "").trim() : "";

    if (!empMap.has(empId)) {
      empMap.set(empId, {
        id: empId,
        employeeId: empId,
        rawName,
        name: cleanEmployeeName(rawName) || empId,
        role: dept || "Costaff Global Pvt Ltd",
        department: dept || "Costaff Global Pvt Ltd",
        clientId: "CLI-COSTAFF",
        client: "Costaff Global",
        project: "General",
        location: loc || "Not specified",
        shiftKey: "general",
        shiftStart: "09:00",
        shiftEnd: "18:00",
        breakMinutes: 60,
        dailyCap: 8,
      });
    }

    const calc = computePunchDuration(first, last, 60, 8);
    const entryType = calc.netHours > 0 && calc.netHours < 5.5 ? "Half Day" : "Work";
    datesSeen.push(isoDate);

    parsedRecords.push({
      id: `IMP-${empId}-${isoDate}-${i}`,
      employeeId: empId,
      date: isoDate,
      entryType,
      startTime: hhmmssToHHMM(first),
      endTime: hhmmssToHHMM(last),
      firstPunch: first,
      lastPunch: last,
      breakMinutes: calc.breakMinutes,
      netHours: calc.netHours,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      billable: true,
      task: `${first} – ${last}`,
      notes: `${dept || "Costaff Global Pvt Ltd"} • First: ${first}, Last: ${last}${loc ? ` • ${loc}` : ""}`,
    });
  }

  if (parsedRecords.length === 0) {
    return { error: "No valid punch records found below the header row." };
  }

  datesSeen.sort();
  return {
    employees: Array.from(empMap.values()),
    records: parsedRecords,
    summary: {
      rowCount: parsedRecords.length,
      empCount: empMap.size,
      firstDate: datesSeen[0],
      lastDate: datesSeen[datesSeen.length - 1],
    },
  };
}

/**
 * Unique employees extracted dynamically from RAW_PUNCH_RECORDS.
 */
export const PUNCH_EMPLOYEES = Array.from(
  RAW_PUNCH_RECORDS.reduce((map, row) => {
    if (!map.has(row.empId)) {
      map.set(row.empId, {
        id: row.empId,
        employeeId: row.empId,
        rawName: row.empName,
        name: cleanEmployeeName(row.empName),
        role: row.department,
        department: row.department,
        clientId: "CLI-COSTAFF",
        client: "Costaff Global",
        project: "General",
        location: row.location || "Not specified",
        shiftKey: "general",
        shiftStart: "09:00",
        shiftEnd: "18:00",
        breakMinutes: 60,
        dailyCap: 8,
      });
    }
    return map;
  }, new Map()).values()
);

/**
 * Converts all 162 punch rows into time-entry records for MyTimesheetView,
 * TimeTrackerView, and ReportsView.
 */
export function buildPunchTimeRecords() {
  return RAW_PUNCH_RECORDS.map((row, idx) => {
    const isoDate = ddmmyyyyToIso(row.date);
    const calc = computePunchDuration(row.first, row.last, 60, 8);
    const entryType = calc.netHours > 0 && calc.netHours < 5.5 ? "Half Day" : "Work";
    return {
      id: `PUNCH-${row.empId}-${isoDate}-${idx}`,
      employeeId: row.empId,
      date: isoDate,
      entryType,
      startTime: hhmmssToHHMM(row.first),
      endTime: hhmmssToHHMM(row.last),
      firstPunch: row.first,
      lastPunch: row.last,
      breakMinutes: calc.breakMinutes,
      netHours: calc.netHours,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      billable: true,
      task: `${row.first} – ${row.last}`,
      notes: `${row.department} • First: ${row.first}, Last: ${row.last}${row.location ? ` • ${row.location}` : ""}`,
    };
  });
}

/**
 * Builds complete November 2026 attendance records for all 9 employees across
 * all 30 calendar days using real punch rows (Sunday = Weekly Off, missing = Absent).
 */
export function buildPunchAttendanceRecords() {
  const byEmpDate = new Map();
  RAW_PUNCH_RECORDS.forEach((row) => {
    byEmpDate.set(`${row.empId}|${ddmmyyyyToIso(row.date)}`, row);
  });

  const records = [];
  for (const emp of PUNCH_EMPLOYEES) {
    for (let day = 1; day <= 30; day += 1) {
      const dt = new Date(2026, 10, day);
      const dateKey = `2026-11-${String(day).padStart(2, "0")}`;
      const isSunday = dt.getDay() === 0;
      const punch = byEmpDate.get(`${emp.id}|${dateKey}`);

      if (punch) {
        const calc = computePunchDuration(punch.first, punch.last, 60, 8);
        const firstSecs = hhmmssToSeconds(punch.first) || 0;
        const graceLimit = 9 * 3600 + 30 * 60; // 09:30:00 grace threshold
        const lateMinutes = firstSecs > graceLimit ? Math.round((firstSecs - 9 * 3600) / 60) : 0;

        let status = "Present";
        if (calc.netHours < 5.5) status = "Half Day";
        else if (lateMinutes > 30) status = "Late";

        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: punch.location || "Not specified",
          department: punch.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: punch.first,
          clockOut: punch.last,
          breakMinutes: calc.breakMinutes,
          netHours: calc.netHours,
          overtimeHours: calc.overtimeHours,
          isLate: status === "Late",
          lateMinutes,
          status,
          missingPunch: false,
          managerComments: `Punch report: First ${punch.first}, Last ${punch.last}.`,
          activityHistory: [
            {
              id: `act-${emp.id}-${dateKey}`,
              action: "First/Last punch imported",
              actor: "Report (01/12/2026)",
              time: `${dateKey} ${punch.first}`,
            },
          ],
          regularizationHistory: [],
        });
      } else if (isSunday) {
        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: emp.location,
          department: emp.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: "—",
          clockOut: "—",
          breakMinutes: 0,
          netHours: 0,
          overtimeHours: 0,
          isLate: false,
          lateMinutes: 0,
          status: "Weekly Off",
          missingPunch: false,
          managerComments: "",
          activityHistory: [],
          regularizationHistory: [],
        });
      } else {
        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: emp.location,
          department: emp.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: "—",
          clockOut: "—",
          breakMinutes: 0,
          netHours: 0,
          overtimeHours: 0,
          isLate: false,
          lateMinutes: 0,
          status: "Absent",
          missingPunch: false,
          managerComments: "No punch record in November 2026 report.",
          activityHistory: [],
          regularizationHistory: [],
        });
      }
    }
  }
  return records;
}

/**
 * Builds Team Timesheet summary rows for all 9 employees from their actual
 * November 2026 punch records (scoped to the last full week: Mon Nov 23 – Sun Nov 29, 2026).
 */
export function buildPunchTeamTimesheets() {
  const weekDates = [
    { dateKey: "2026-11-23", dayShort: "Mon", shortLabel: "Nov 23" },
    { dateKey: "2026-11-24", dayShort: "Tue", shortLabel: "Nov 24" },
    { dateKey: "2026-11-25", dayShort: "Wed", shortLabel: "Nov 25" },
    { dateKey: "2026-11-26", dayShort: "Thu", shortLabel: "Nov 26" },
    { dateKey: "2026-11-27", dayShort: "Fri", shortLabel: "Nov 27" },
    { dateKey: "2026-11-28", dayShort: "Sat", shortLabel: "Nov 28" },
    { dateKey: "2026-11-29", dayShort: "Sun", shortLabel: "Nov 29" },
  ];
  const weekSet = new Set(weekDates.map((d) => d.dateKey));
  const allEntries = buildPunchTimeRecords();

  return PUNCH_EMPLOYEES.map((emp) => {
    const empAll = allEntries.filter((e) => e.employeeId === emp.id);
    const empWeek = empAll.filter((e) => weekSet.has(e.date));
    const regularHours = Number(empWeek.reduce((s, e) => s + e.regularHours, 0).toFixed(2));
    const overtimeHours = Number(empWeek.reduce((s, e) => s + e.overtimeHours, 0).toFixed(2));
    const totalHours = Number((regularHours + overtimeHours).toFixed(2));
    const breakMinutes = empWeek.reduce((s, e) => s + e.breakMinutes, 0);
    const byDate = new Map(empWeek.map((e) => [e.date, e.netHours]));
    const monthDays = empAll.length;

    return {
      id: `TS-${emp.id}`,
      employeeId: emp.id,
      employeeName: emp.name,
      role: emp.role,
      email: "—",
      clientId: emp.clientId,
      client: emp.client,
      project: emp.project,
      workLocation: emp.location,
      reportingManager: "Costaff Global Pvt Ltd",
      regularHours,
      overtimeHours,
      totalHours,
      billableHours: totalHours,
      nonBillableHours: 0,
      breakMinutes,
      submissionDate: totalHours > 0 ? "Dec 01, 2026" : "—",
      status: totalHours > 0 ? "Submitted" : "Missing",
      period: "Nov 23 – Nov 29, 2026",
      comments: `${monthDays} punch day(s) recorded across November 2026 report.`,
      days: weekDates.map((d) => ({
        dateKey: d.dateKey,
        dayShort: d.dayShort,
        shortLabel: d.shortLabel,
        hours: byDate.get(d.dateKey) || 0,
      })),
      activity: [
        {
          id: `act-ts-${emp.id}`,
          action: "Imported from First & Last Record report",
          actor: "Report (01/12/2026)",
          time: "01/12/2026 at 11:41",
        },
      ],
    };
  });
}
