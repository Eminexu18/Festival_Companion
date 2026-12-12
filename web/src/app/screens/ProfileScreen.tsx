import { useAppStore } from '../store'

export default function ProfileScreen() {
  const player = useAppStore((s) => s.player)
  return (
    <section className="p-4">
      <h1 className="text-xl font-bold">Profil</h1>
      <p className="mt-2 text-slate-300">
        {player.name} · nivel {player.level} · {player.xp} XP
      </p>
    </section>
  )
}