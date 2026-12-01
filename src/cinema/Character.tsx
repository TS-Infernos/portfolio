import { motion, useScroll, useTransform } from 'motion/react'
import { asset } from '../data/assets'

export function Character() {
  const { scrollY } = useScroll()
  const opacity = useTransform(scrollY, value => {
    const fadeDistance = Math.max(1, window.innerHeight * .75)
    return Math.max(0, 1 - value / fadeDistance)
  })

  return <motion.div className="atmosphere-subject" style={{ opacity }}>
    <img src={asset('videos/ts-poster.webp')} alt="" fetchPriority="high" />
  </motion.div>
}
