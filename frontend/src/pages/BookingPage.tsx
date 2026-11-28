import React, { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Wrench } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Button, formatInr } from '../components/ui/DesignPrimitives';

const SERVICES = [
  { id: 'ac-service', name: 'AC Foam-Jet Servicing & Checkup', priceInr: 599, duration: '60 mins' },
  { id: 'ro-service', name: 'RO Water Purifier Filter & TDS Check', priceInr: 399, duration: '45 mins' },
  { id: 'appliance-install', name: 'Home Appliance Installation & Demo', priceInr: 449, duration: '45 mins' },
];

const SLOTS = ['09:30 AM – 11:00 AM', '11:30 AM – 01:00 PM', '02:30 PM – 04:00 PM', '04:30 PM – 06:00 PM'];

export const BookingPage: React.FC = () => {
  const { bookings, addBooking, updateBookingStatus, showToast } = useStore();
  const [selectedServiceId, setSelectedServiceId] = useState(SERVICES[0].id);
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const selectedService = SERVICES.find((s) => s.id === selectedServiceId) ?? SERVICES[0];
  const isSunday = new Date(date).getDay() === 0;

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isSunday) return setError('Sundays are closed for technician visits. Please choose Monday–Saturday.');
    if (customerName.trim().length < 2) return setError('Please enter your name.');
    if (!/^\d{10}$/.test(phone.trim())) return setError('Please enter a valid 10-digit mobile number.');
    if (address.trim().length < 5) return setError('Please enter your service address.');

    const duplicate = bookings.some(
      (b) => b.date === date && b.slotLabel === selectedSlot && b.status !== 'Cancelled'
    );
    if (duplicate) return setError('This time slot is already booked. Please pick another slot.');

    const referenceNo = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
    addBooking({
      referenceNo,
      serviceName: selectedService.name,
      priceInr: selectedService.priceInr,
      date,
      slotLabel: selectedSlot,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      status: 'Confirmed',
    });
    setConfirmedRef(referenceNo);
    showToast(`Booking confirmed (${referenceNo})`);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-20">
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-2">
        <div className="flex items-center gap-2 text-[#2456E6] font-bold text-xs uppercase tracking-wider">
          <Wrench size={15} />
          Online Service Booking
        </div>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
          Book a Verified Technician
        </h1>
        <p className="text-sm text-[#5B6372]">
          Step-by-step booking: Service → Date → Time Slot → Details → Confirm. Working hours: Mon–Sat, 9:30 AM – 6:00 PM.
        </p>
      </div>

      {confirmedRef && (
        <div className="bg-[#137A46]/10 border border-[#137A46]/30 rounded-[12px] p-5 flex items-center gap-3 text-[#137A46]">
          <CheckCircle2 size={24} className="shrink-0" />
          <div>
            <div className="font-heading font-bold text-base">
              Booking Confirmed! Reference: {confirmedRef}
            </div>
            <div className="text-sm">
              {selectedService.name} on {date} ({selectedSlot})
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleBook}
          className="lg:col-span-7 bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-5"
        >
          {error && (
            <div className="p-3 rounded-[10px] bg-[#C62828]/10 text-[#C62828] text-sm font-medium">{error}</div>
          )}

          {/* 1. Service */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-[#14213D]">1. Choose Service</label>
            <div className="space-y-2">
              {SERVICES.map((srv) => (
                <label
                  key={srv.id}
                  className={`flex items-center justify-between p-3.5 rounded-[10px] border-2 cursor-pointer ${
                    selectedServiceId === srv.id
                      ? 'border-[#2456E6] bg-[#2456E6]/6'
                      : 'border-[#E5E1D8] hover:border-[#14213D]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="service"
                      checked={selectedServiceId === srv.id}
                      onChange={() => setSelectedServiceId(srv.id)}
                      className="w-4 h-4 accent-[#2456E6]"
                    />
                    <div>
                      <div className="text-sm font-bold text-[#14213D]">{srv.name}</div>
                      <div className="text-xs text-[#5B6372]">{srv.duration}</div>
                    </div>
                  </div>
                  <span className="font-heading font-extrabold text-sm text-[#14213D] tabular-nums">
                    {formatInr(srv.priceInr)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 2. Date & 3. Time Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#14213D] mb-1.5">
                <Calendar size={14} className="inline mr-1" /> 2. Select Date
              </label>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#14213D] mb-1.5">
                <Clock size={14} className="inline mr-1" /> 3. Available Slot
              </label>
              {isSunday ? (
                <div className="h-12 px-3 flex items-center rounded-[10px] bg-[#C62828]/10 text-[#C62828] text-xs font-semibold">
                  Closed on Sundays — pick another day
                </div>
              ) : (
                <select
                  value={selectedSlot}
                  onChange={(e) => setSelectedSlot(e.target.value)}
                  className="w-full h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold"
                >
                  {SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* 4. Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Full Name *"
              className="h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm"
            />
            <input
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              placeholder="10-Digit Mobile *"
              className="h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm tabular-nums"
            />
          </div>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Full Service Address & Landmark *"
            className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm"
          />

          <Button type="submit" variant="buy" fullWidth disabled={isSunday}>
            Book Now • {formatInr(selectedService.priceInr)}
          </Button>
        </form>

        {/* Your Bookings */}
        <aside className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-[var(--shadow-soft)] space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#14213D]">Your Bookings ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-[#5B6372]">No bookings yet. Your confirmed appointments will appear here.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.referenceNo} className="p-4 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#14213D]">{b.referenceNo}</span>
                    <Badge tone={b.status === 'Cancelled' ? 'offer' : 'success'}>{b.status}</Badge>
                  </div>
                  <div className="text-sm font-bold text-[#14213D]">{b.serviceName}</div>
                  <div className="text-xs text-[#5B6372]">
                    {b.date} • {b.slotLabel}
                  </div>
                  {b.status !== 'Cancelled' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => {
                          updateBookingStatus(b.referenceNo, 'Rescheduled', b.date, SLOTS[2]);
                          showToast(`Rescheduled ${b.referenceNo}`);
                        }}
                        className="text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        onClick={() => {
                          updateBookingStatus(b.referenceNo, 'Cancelled');
                          showToast(`Cancelled ${b.referenceNo}`);
                        }}
                        className="text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
