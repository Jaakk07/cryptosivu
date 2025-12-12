/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import './App.css'

const App = () => {
  const [prices, setPrices] = useState([])
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [downStreak, setDownStreak] = useState(0)
  const [tradingVolumes, setTradingVolumes] = useState([])
  const [profitMessage, setProfitMessage] = useState('')


  const canvasRef = useRef(null)

  const handleFind = () => {
    const unixFrom = Math.floor(new Date(dateFrom).getTime() / 1000)
    const unixTo = Math.floor(new Date(dateTo).getTime() / 1000 + 3600)
    axios
      .get(`https://api.coingecko.com/api/v3/coins/bitcoin/market_chart/range?vs_currency=eur&from=${unixFrom}&to=${unixTo}`)
      .then(response => {
        setPrices(response.data.prices)
        setTradingVolumes(response.data.total_volumes)


      })
  }

  const maxVolumeEntry = tradingVolumes.length > 0
    ? tradingVolumes.reduce((max, curr) => curr[1] > max[1] ? curr : max)
    : [0, 0]

  const maxVolume = maxVolumeEntry[1]
  const maxVolumeTimestamp = maxVolumeEntry[0]
  const maxVolumeDate = maxVolumeTimestamp
    ? new Date(maxVolumeTimestamp).toLocaleDateString()
    : ''

  const pricesClosestToMidnight = () => {
    const days = {}

    prices.forEach(([timestamp, price]) => {
      const dayKey = new Date(timestamp).toISOString().split('T')[0]
      const midnight = new Date(dayKey).getTime
      const diff = Math.abs(timestamp - midnight)

      if (!days[dayKey] || diff < days[dayKey].diff) {
        days[dayKey] = { price, diff }
      }
    })

    return Object.values(days).map(day => day.price)
  }

  const longestDownStreak = (dailyPrices) => {
    let currentStreak = 0
    let maxStreak = 0

    for (let i = 1; i < dailyPrices.length; i++) {
      if (dailyPrices[i] < dailyPrices[i - 1]) {
        currentStreak++
        maxStreak = Math.max(maxStreak, currentStreak)
      } else {
        currentStreak = 0
      }
    }
    return maxStreak
  }


  const findBestBuySell = (prices) => {

    let minPrice = prices[0][1]
    let minTime = prices[0][0]

    let maxProfit = 0
    let bestBuy = null
    let BestSell = null

    for (let i = 1; i < prices.length; i++) {
      const [time, price] = prices[i]

      if (time > minTime) {
        const profit = price - minPrice

        if (profit > maxProfit) {
          maxProfit = profit
          bestBuy = minTime
          BestSell = time
        }
      }
      if (price < minPrice) {
        minPrice = price
        minTime = time
      }
    }
    if (maxProfit > 0 && new Date(bestBuy).getDay() !== new Date(BestSell).getDay()) {
      setProfitMessage(`To maximize your profit, \n buy on ${new Date(bestBuy).toLocaleDateString()} and sell on ${new Date(BestSell).toLocaleDateString()}`)
    } else {
      setProfitMessage("You shouldn't buy nor sell any bitcoin in the given date range")
    }
  }

  useEffect(() => {
    if (prices.length === 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    canvas.width = 575
    canvas.height = 300

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fill = '#fff'
  

    const xs = prices.map(p => p[0])
    const ys = prices.map(p => p[1])

    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)

    const margin = 60

    const plotWidth = canvas.width - margin * 2
    const plotHeight = canvas.height - margin * 2

    const scaleX = x =>
      margin + ((x - minX) / (maxX - minX)) * plotWidth

    const scaleY = y =>
      canvas.height - margin - ((y - minY) / (maxY - minY)) * plotHeight
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#000000cc'

    // y axis
    ctx.beginPath()
    ctx.moveTo(margin, margin)
    ctx.lineTo(margin, canvas.height - margin)
    ctx.stroke()

    // x axis
    ctx.beginPath()
    ctx.moveTo(margin, canvas.height - margin)
    ctx.lineTo(canvas.width - margin, canvas.height - margin)
    ctx.stroke()

    ctx.fill = '#000'

    ctx.textAlign = 'center'
    ctx.font = '16px sans-serif'
    ctx.fillText('Price (€)', canvas.width /2, margin -20)

    ctx.font = '10px sans-serif'
    ctx.textAlign = 'center'


    ctx.textAlign = 'center'
    const xStep = (maxX - minX) / 3
    for (let i = 0; i <= 3; i++) {
      const t = minX + xStep * i
      const x = scaleX(t)
      const date = new Date(t).toLocaleDateString()
      ctx.fillText(date, x, canvas.height - margin + 15)
    }

    ctx.textAlign = 'right'
    const yStep = (maxY - minY) / 3
    for (let i = 0; i <= 3; i++) {
      const yValue = minY + yStep * i
      const y = scaleY(yValue)
      ctx.fillText(yValue.toFixed(2), margin - 5, y + 4)
    }

    ctx.save()
    ctx.beginPath()
    ctx.rect(margin, margin, plotWidth, plotHeight)
    ctx.clip()


    ctx.beginPath()
    ctx.lineWidth = 2
    ctx.strokeStyle = "#000"

    prices.forEach(([t, price], i) => {
      const x = scaleX(t)
      const y = scaleY(price)

      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })

    ctx.stroke()

    ctx.restore()

    const dailyPrices = pricesClosestToMidnight(prices)
    const longestStreak = longestDownStreak(dailyPrices)
    setDownStreak(longestStreak)
    findBestBuySell(prices)
  }, [prices])

  return (
    <div>
      <div className='page'>
        <h1>Bitcoin history</h1>

        <p>Select date range to see bitcoin statistics during that time</p>
        From: <input type='date' value={dateFrom} onChange={(event) => setDateFrom(event.target.value)}></input>
        <br />
        To: <input className='move' type='date' value={dateTo} onChange={(event) => setDateTo(event.target.value)}></input>
        <br />
        <button onClick={handleFind}>See history</button>
      </div>
      <br /><br />
      {prices.length > 0 && (
        <div>
          <div className='statistics'>
            <h2>Statistics</h2>
            <p>Between {new Date(dateFrom).toLocaleDateString()} - {new Date(dateTo).toLocaleDateString()}</p>
          </div>
          <div className='canvas'>
            <div className='chart'>
              
              <p> <img src='https://www.svgrepo.com/show/452169/bitcoin.svg'  height={20} width={25}/>Bitcoin (BTC)</p>
              <canvas ref={canvasRef} style={{ border: '1px solid #000' }}></canvas>
            </div>
            <div className='statisticsTexts'>
              {downStreak > 0 && (
                <p>Price decreased {downStreak} days in a row</p>
              )}

              <p>Highest trading volume was <br />{maxVolume.toFixed(2)} € on {maxVolumeDate}</p>
              <p className='preFormatted'>{profitMessage}</p>
            </div>
          </div>
        </div>
      )}



    </div>
  )
}

export default App
