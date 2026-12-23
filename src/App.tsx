import Footer from '@/components/layout/Footer'
import Header from '@/components/layout/Header'
import Demos from '@/components/sections/Demos'
import Projects from '@/components/sections/Projects'
import Stack from '@/components/sections/Stack'
import ScrollArea from '@/components/ui/ScrollArea'
import { useTheme } from '@/hooks/useTheme'

function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <ScrollArea type="hover" className={`h-dvh ${theme === 'dark' ? 'dark bg-neutral-950 text-neutral-100' : 'bg-[#f3ead9] text-neutral-900'}`}>
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <main>
        <Stack />
        <Projects />
        <Demos />
      </main>
      <Footer theme={theme} />
    </ScrollArea>
  )
}

export default App
