export type VehicleCategory = 'Sedans' | 'Compact SUVs' | 'SUVs' | 'Tourist Travellers';

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Sedans',
  'Compact SUVs',
  'SUVs',
  'Tourist Travellers',
];

export type TripStatus = 'Active' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Paid' | 'Pending';
export type PaymentChannel = 'UPI' | 'Bank Transfer' | 'Cash' | 'Corporate Credit';
export type DriverStatus = 'Available' | 'On Trip' | 'Off Duty';
export type VehicleStatus = 'Available' | 'On Trip' | 'Maintenance';
export type LeadStatus = 'New' | 'Quoted' | 'Converted' | 'Lost';
export type LeadPriority = 'High' | 'Medium' | 'Low';
export type LeadSource = 'Website' | 'Phone' | 'Corporate' | 'Referral';

export type NavSection =
  | 'dashboard'
  | 'bookings'
  | 'invoices'
  | 'drivers'
  | 'vehicles'
  | 'leads'
  | 'customers'
  | 'payments'
  | 'expenses'
  | 'settings';

export interface SyncMeta {
  version: number;
  clientUpdatedAtMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking extends SyncMeta {
  id: string;
  userId: string;
  customerName: string;
  companyName: string;
  customerAddress: string;
  customerPhone: string;
  pickupLocation: string;
  dropLocation: string;
  tripPackage: string;
  pickupTime: string;
  vehicleCategory: VehicleCategory;
  vehicleModel: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  tripStatus: TripStatus;
  paymentStatus: PaymentStatus;
  paymentChannel: string;
  baseAmount: number;
  tollCharges: number;
  parkingCharges: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  expenseAmount: number;
  fuelExpense: number;
  driverBata: number;
  tollExpense: number;
  parkingExpense: number;
  otherExpense: number;
  expenseNotes: string;
  distanceKm: number;
  tripDate: string;
}

export interface Driver extends SyncMeta {
  id: string;
  userId: string;
  name: string;
  phone: string;
  address: string;
  licenseNumber: string;
  aadharNumber: string;
  documentsUploaded: string;
  assignedVehicle: string;
  vehicleCategory: VehicleCategory;
  status: DriverStatus;
  tripsCompleted: number;
  earningsTotal: number;
}

export interface Vehicle extends SyncMeta {
  id: string;
  userId: string;
  registrationNumber: string;
  modelName: string;
  manufacturingYear: string;
  category: VehicleCategory;
  status: VehicleStatus;
  maintenanceCost: number;
  serviceDate: string;
  nextServiceDate: string;
  serviceKilometers: number;
  presentRunningKilometers: number;
  nextServiceKilometers: number;
  partsChanged: string;
  insuranceDetails: string;
  insuranceExpiryDate: string;
  fitnessDetails: string;
  fitnessExpiryDate: string;
  pollutionDetails: string;
  pollutionExpiryDate: string;
  serviceNotes: string;
}

export interface Lead extends SyncMeta {
  id: string;
  userId: string;
  clientName: string;
  clientPhone: string;
  customerAddress: string;
  clientEmail: string;
  pickupLocation: string;
  dropLocation: string;
  routeSummary: string;
  travelDateTime: string;
  tripType: string;
  preferredCategory: VehicleCategory;
  quotedAmount: number;
  status: LeadStatus;
  priority: LeadPriority;
  passengersCount: number;
  tripNotes: string;
  source: LeadSource;
  referrerName: string;
  referrerPhone: string;
  referrerOrganization: string;
  referralCommission: string;
  commissionStatus: string;
  referenceNotes: string;
}

export interface Customer extends SyncMeta {
  id: string;
  userId: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  companyName: string;
  gstin: string;
  totalBookings: number;
  totalBilled: number;
  pendingBalance: number;
}

export interface PaymentRecord extends SyncMeta {
  id: string;
  userId: string;
  paymentCategory: string;
  paymentNotes: string;
  amount: number;
  paidTo: string;
  recipientPhone: string;
  paymentChannel: string;
  paymentStatus: PaymentStatus;
  paymentDate: string;
  referenceNumber: string;
  bookingId: string;
}

export interface WorkspaceProfile extends SyncMeta {
  userId: string;
  agencyName: string;
  agencyGstin: string;
  defaultGstPercent: number;
  companyName: string;
  businessType: string;
  fleetSize: string;
  website: string;
  ownerName: string;
  ownerDesignation: string;
  ownerPhone: string;
  companyAddress: string;
  city: string;
  state: string;
  pincode: string;
  mobileNumber: string;
  alternatePhone: string;
  businessEmail: string;
  whatsappNumber: string;
  panNumber: string;
  invoicePrefix: string;
  subPlanId: string;
  subPlanName: string;
  subPriceInr: number;
  subIsTrial: boolean;
  subCouponCode: string;
  subActivatedAtMillis: number;
  subExpiresAtMillis: number;
}

export interface OperatorSession {
  uid: string;
  email: string;
  displayName: string;
  role: 'Tenant Operator' | 'Master Admin';
}
