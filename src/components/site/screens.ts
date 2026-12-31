/**
 * The real KEPLIX screens on the home page, by room of the garage. The pictures are in public/screens: <key>-d.webp from a laptop
 * and <key>-p.webp from a phone, all from a test garage with sample names and amounts.
 */
export type Screen = { key: string; name: string; /** what the address bar of the picture shows after keplix.co.in/app/ */ path: string };
export type Room = { name: string; title: string; text: string; screens: Screen[] };

/** This one has no phone picture. */
export const LAPTOP_ONLY = "search";

export const ROOMS: Room[] = [
  { name: "Whole garage", title: "Your whole garage on one screen", text: "Cars in the garage, bills waiting for a yes, and the money collected today.", screens: [
    { key: "today", name: "Dashboard", path: "today" },
    { key: "search", name: "Search by number plate", path: "search" },
    { key: "notifications", name: "Notifications", path: "notifications" },
    { key: "help", name: "Help", path: "help" },
    { key: "settings", name: "Settings", path: "settings" },
    { key: "garage", name: "Garage details", path: "settings/garage" },
    { key: "booking", name: "Online booking link", path: "settings/booking" },
    { key: "roles", name: "Team roles", path: "settings/roles" },
    { key: "role", name: "What a role can do", path: "settings/roles" },
    { key: "data", name: "Your data", path: "settings/data" },
  ] },
  { name: "Jobs and bookings", title: "Jobs and bookings", text: "Cloud job cards, intake photos, body damage marking and the customer’s signature.", screens: [
    { key: "appointments", name: "Appointments", path: "appointments" },
    { key: "appt-new", name: "New appointment", path: "appointments/new" },
    { key: "appt", name: "One appointment", path: "appointments" },
    { key: "job-new", name: "New job", path: "jobs/new" },
    { key: "job-quick", name: "Quick job", path: "jobs/quick" },
    { key: "checkin", name: "Check-in photos", path: "jobs/checkin" },
  ] },
  { name: "Work floor", title: "The work floor", text: "See every car, who is working on it, and which one is still waiting.", screens: [
    { key: "jobs", name: "Jobs board", path: "jobs" },
    { key: "jobs-all", name: "All jobs", path: "jobs/all" },
    { key: "job", name: "Job card", path: "jobs" },
    { key: "job-est", name: "Estimate", path: "jobs" },
    { key: "job-ready", name: "Work finished", path: "jobs" },
    { key: "workload", name: "Mechanic workload", path: "workload" },
    { key: "handover", name: "Handover", path: "jobs/handover" },
    { key: "gatepass", name: "Gate pass", path: "jobs/gatepass" },
    { key: "job-print", name: "Printed job card", path: "jobs/print" },
  ] },
  { name: "Parts and cash", title: "Inventory and payments", text: "Parts stock, GST bills, direct UPI with 0% commission, and the cash counted at day end.", screens: [
    { key: "bills", name: "Bills and payments", path: "bills" },
    { key: "bill", name: "One bill", path: "bills" },
    { key: "bill-print", name: "Printed GST bill", path: "bills/print" },
    { key: "bill-new", name: "New bill", path: "bills/new" },
    { key: "receipt", name: "Receipt", path: "bills/receipt" },
    { key: "credit", name: "Credit note", path: "bills/credit-note" },
    { key: "dues", name: "Dues (udhar)", path: "udhaar" },
    { key: "due", name: "One customer’s dues", path: "udhaar" },
    { key: "hisab", name: "Daily hisab", path: "cash" },
    { key: "parts", name: "Stock", path: "parts" },
    { key: "part", name: "One part", path: "parts" },
    { key: "part-new", name: "Add a part", path: "parts/new" },
    { key: "purchases", name: "Purchases", path: "purchases" },
    { key: "suppliers", name: "Suppliers", path: "suppliers" },
  ] },
  { name: "Customers", title: "Customers and vehicles", text: "Service records, maintenance reminders and owner details, for two-wheelers and cars.", screens: [
    { key: "customers", name: "Customer list", path: "customers" },
    { key: "customer", name: "One customer", path: "customers" },
    { key: "vehicle", name: "Car history", path: "vehicles" },
    { key: "statement", name: "Statement", path: "customers/statement" },
    { key: "customer-new", name: "Add a customer", path: "customers/new" },
    { key: "groups", name: "Customer groups", path: "customers/groups" },
    { key: "import", name: "Bring your old list", path: "customers/import" },
    { key: "reminders", name: "Service reminders", path: "reminders" },
    { key: "reviews", name: "Reviews", path: "reviews" },
    { key: "complaints", name: "Complaints", path: "complaints" },
  ] },
  { name: "Team", title: "Your team", text: "Attendance, salaries and incentives, with a separate login for each person.", screens: [
    { key: "team", name: "Today’s team", path: "team" },
    { key: "attendance", name: "Attendance", path: "attendance" },
    { key: "staff", name: "Staff", path: "staff" },
    { key: "member", name: "One staff member", path: "staff" },
    { key: "staff-new", name: "Add staff", path: "staff/new" },
    { key: "payroll", name: "Salaries", path: "payroll" },
    { key: "incentives", name: "Incentives", path: "incentives" },
    { key: "catalogue", name: "Service price list", path: "catalogue" },
  ] },
  { name: "Owner’s cabin", title: "Reports for the owner", text: "What the garage earned, where it came from, and which jobs earn too little.", screens: [
    { key: "reports", name: "Reports", path: "reports" },
    { key: "r-sales", name: "Sales", path: "reports/sales" },
    { key: "r-profit", name: "Profit for each job", path: "reports/profit" },
    { key: "r-jobs", name: "Jobs", path: "reports/jobs" },
    { key: "r-customers", name: "Customers", path: "reports/customers" },
    { key: "r-stock", name: "Stock", path: "reports/stock" },
    { key: "r-dues", name: "Dues", path: "reports/udhaar" },
    { key: "export", name: "Export for CA / Tally", path: "export" },
    { key: "audit", name: "Who changed what", path: "audit" },
  ] },
];
