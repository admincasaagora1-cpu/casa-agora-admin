export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#151c2a] to-[#1a2438]">
      {children}
    </div>
  )
}
