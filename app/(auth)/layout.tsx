export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-[#EEF5F0] text-emerald-950"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(2, 44, 34, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(2, 44, 34, 0.06) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {children}
    </div>
  );
}