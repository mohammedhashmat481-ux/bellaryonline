import React from 'react';
import {
  Calendar,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AccountPage: React.FC = () => {
  const { orders, bookings, wishlistIds, returns, navigate, showToast } = useStore();

  const tiles = [
    {
      title: 'Profile',
      desc: 'Name, phone & email',
      icon: User,
      onClick: () => showToast('Profile settings ready once authentication is connected'),
    },
    {
      title: 'Orders',
      desc: `${orders.length} order(s)`,
      icon: Package,
      onClick: () => navigate({ name: 'track-order' }),
    },
    {
      title: 'Track Order',
      desc: 'Live delivery timeline',
      icon: Truck,
      onClick: () => navigate({ name: 'track-order' }),
    },
    {
      title: 'Bookings',
      desc: `${bookings.length} service booking(s)`,
      icon: Calendar,
      onClick: () => navigate({ name: 'booking' }),
    },
    {
      title: 'Wishlist',
      desc: `${wishlistIds.length} saved item(s)`,
      icon: Heart,
      onClick: () => showToast(`${wishlistIds.length} items in Wishlist`),
    },
    {
      title: 'Returns',
      desc: `${returns.length} return request(s)`,
      icon: RotateCcw,
      onClick: () => navigate({ name: 'returns' }),
    },
    {
      title: 'Refund Status',
      desc: 'Track approved refunds',
      icon: RefreshCw,
      onClick: () => navigate({ name: 'returns' }),
    },
    {
      title: 'Addresses',
      desc: 'Saved delivery PINs',
      icon: MapPin,
      onClick: () => showToast('Saved addresses ready once PostgreSQL auth is active'),
    },
    {
      title: 'Change Password',
      desc: 'Update account security',
      icon: KeyRound,
      onClick: () => showToast('Password update ready once PostgreSQL auth is active'),
    },
    {
      title: 'Logout',
      desc: 'Sign out safely',
      icon: LogOut,
      onClick: () => navigate({ name: 'home' }),
    },
  ];

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-20">
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 shadow-[var(--shadow-soft)]">
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">Your Account</h1>
        <p className="text-sm text-[#5B6372] mt-1">
          Manage your orders, track deliveries, book services, or request a return.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.title}
              onClick={tile.onClick}
              className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 text-left shadow-[var(--shadow-soft)] hover:border-[#2456E6] hover:shadow-[var(--shadow-elevated)] transition-all flex flex-col gap-3 cursor-pointer"
            >
              <div className="w-11 h-11 rounded-[10px] bg-[#2456E6]/10 text-[#2456E6] flex items-center justify-center">
                <Icon size={22} />
              </div>
              <div>
                <div className="font-heading font-bold text-base text-[#14213D]">{tile.title}</div>
                <div className="text-xs text-[#5B6372] mt-0.5">{tile.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
};
