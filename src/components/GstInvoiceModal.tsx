import { Printer, X } from 'lucide-react';
import type { Booking, WorkspaceProfile } from '../types/crm';
import { formatDateDisplay, formatINR, formatNumber } from '../utils/formatters';

export function GstInvoiceModal({
  booking,
  workspace,
  onClose,
}: {
  booking: Booking | null;
  workspace: WorkspaceProfile;
  onClose: () => void;
}) {
  if (!booking) return null;

  const invoiceNumber = `${workspace.invoicePrefix || 'INV'}-${booking.id.replace(/[^a-zA-Z0-9]/g, '').slice(-5).toUpperCase()}`;
  const halfGst = Math.round(booking.gstAmount / 2);
  const otherHalfGst = booking.gstAmount - halfGst;
  const halfRate = (booking.gstPercent || 0) / 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="GST Tax Invoice"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-lg shadow-xl max-h-[92vh] flex flex-col print:max-h-none print:shadow-none print:border-0">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 no-print">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              GST Tax Invoice · {invoiceNumber}
            </h2>
            <p className="text-xs text-slate-500">
              Ready to print or save as PDF via browser print dialog
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-2 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 overflow-y-auto space-y-6 text-sm text-slate-900">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="text-xl font-bold text-slate-900">
                {workspace.companyName || workspace.agencyName}
              </div>
              <div className="mt-1 text-xs text-slate-600 space-y-0.5">
                <div>
                  {workspace.companyAddress}
                  {workspace.city ? `, ${workspace.city}` : ''}
                  {workspace.state ? `, ${workspace.state}` : ''}
                  {workspace.pincode ? ` - ${workspace.pincode}` : ''}
                </div>
                <div>
                  GSTIN: <span className="font-mono font-semibold text-slate-900">{workspace.agencyGstin}</span>
                  {workspace.panNumber && (
                    <>
                      <span className="mx-2">·</span>
                      PAN: <span className="font-mono">{workspace.panNumber}</span>
                    </>
                  )}
                </div>
                <div>
                  {workspace.businessEmail} · {workspace.mobileNumber}
                </div>
              </div>
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tax Invoice
              </div>
              <div className="mt-1 text-lg font-mono font-bold text-slate-900">
                {invoiceNumber}
              </div>
              <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                Trip Date: {formatDateDisplay(booking.tripDate)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-700">
                Payment: {booking.paymentStatus} ({booking.paymentChannel})
              </div>
            </div>
          </div>

          {/* Bill To & Trip Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Billed To</div>
              <div className="font-semibold text-slate-900">{booking.customerName}</div>
              {booking.companyName && (
                <div className="text-xs font-medium text-slate-700">{booking.companyName}</div>
              )}
              {booking.customerAddress && (
                <div className="mt-1 text-xs text-slate-600">{booking.customerAddress}</div>
              )}
              <div className="mt-1 text-xs font-mono text-slate-600">{booking.customerPhone}</div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Trip &amp; Fleet Assignment</div>
              <div className="text-xs text-slate-700 space-y-1">
                <div>
                  <span className="text-slate-500">Route:</span>{' '}
                  <span className="font-medium text-slate-900">
                    {booking.pickupLocation} → {booking.dropLocation}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Package:</span> {booking.tripPackage || 'Standard Charter'}
                  {booking.distanceKm > 0 && ` · ${formatNumber(booking.distanceKm)} km`}
                </div>
                <div>
                  <span className="text-slate-500">Vehicle:</span>{' '}
                  <span className="font-mono">{booking.vehicleNumber}</span> ({booking.vehicleModel || booking.vehicleCategory})
                </div>
                <div>
                  <span className="text-slate-500">Chauffeur:</span> {booking.driverName}
                </div>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">SAC</th>
                  <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                <tr>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">
                      Passenger Transport Service — {booking.vehicleCategory}
                    </div>
                    <div className="text-slate-500">
                      {booking.pickupLocation} to {booking.dropLocation} ({booking.tripPackage || 'Trip Fare'})
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">996412</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(booking.baseAmount)}
                  </td>
                </tr>
                {booking.tollCharges > 0 && (
                  <tr>
                    <td className="py-2.5 px-4 text-slate-700">Highway &amp; FASTag Toll Charges</td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">996412</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(booking.tollCharges)}
                    </td>
                  </tr>
                )}
                {booking.parkingCharges > 0 && (
                  <tr>
                    <td className="py-2.5 px-4 text-slate-700">Parking &amp; Airport Entry Fees</td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">996412</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(booking.parkingCharges)}
                    </td>
                  </tr>
                )}
                {booking.gstAmount > 0 && (
                  <>
                    <tr>
                      <td className="py-2.5 px-4 text-slate-700">CGST ({halfRate}%)</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">—</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(halfGst)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-slate-700">SGST ({halfRate}%)</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">—</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(otherHalfGst)}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-sm">
                  <td colSpan={2} className="py-3 px-4 text-slate-900">
                    Total Invoice Value (INR)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(booking.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Authorized Signatory — {workspace.ownerName}</span>
            <span>Computer-generated GST Tax Invoice</span>
          </div>
        </div>
      </div>
    </div>
  );
}
