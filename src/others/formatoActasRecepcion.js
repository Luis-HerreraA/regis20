const parseActNumber = (value) => {
  const match = String(value).trim().match(/^(\d+)(?:\s*[/-]\s*(\d{4}))?$/)
  if (!match) return null

  return {
    number: Number(match[1]),
    year: match[2] ? Number(match[2]) : null,
  }
}

export const formatReceptionActSummary = (destructionDetails = []) => {
  const details = Array.isArray(destructionDetails) ? destructionDetails : []
  const actNumbers = [
    ...new Set(
      details
        .map((detail) => String(detail?.substance?.reception?.number || '').trim())
        .filter(Boolean),
    ),
  ]

  if (actNumbers.length === 0) return 'sin actas registradas'

  const sortedActNumbers = [...actNumbers].sort((first, second) => {
    const firstParsed = parseActNumber(first)
    const secondParsed = parseActNumber(second)

    if (firstParsed && secondParsed) {
      if (firstParsed.year !== secondParsed.year) {
        if (firstParsed.year === null) return -1
        if (secondParsed.year === null) return 1
        return firstParsed.year - secondParsed.year
      }
      return firstParsed.number - secondParsed.number
    }

    return first.localeCompare(second, 'es', { numeric: true })
  })

  if (sortedActNumbers.length === 1) return `N° ${sortedActNumbers[0]}`

  const parsedActNumbers = sortedActNumbers.map(parseActNumber)
  const canShowRange = parsedActNumbers.every(Boolean) && parsedActNumbers.every(
    (act, index) =>
      index === 0 ||
      (act.year === parsedActNumbers[0].year &&
        act.number === parsedActNumbers[index - 1].number + 1),
  )

  if (canShowRange) {
    return `desde N° ${sortedActNumbers[0]} hasta N° ${sortedActNumbers[sortedActNumbers.length - 1]}`
  }

  return sortedActNumbers.map((actNumber) => `N° ${actNumber}`).join(', ')
}

export const formatDestructionActSummary = (destructionDetails = [], fallbackActNumber = '') => {
  const details = Array.isArray(destructionDetails) ? destructionDetails : []
  const actNumbers = [
    ...new Set(
      details
        .map((detail) => String(detail?.destructionHeader?.act_number || '').trim())
        .filter(Boolean),
    ),
  ]

  if (actNumbers.length === 0 && fallbackActNumber) actNumbers.push(String(fallbackActNumber).trim())
  if (actNumbers.length === 0) return 'sin actas registradas'
  if (actNumbers.length === 1) return actNumbers[0]

  const parsed = actNumbers.map((value) => {
    const match = value.match(/^(\d+)(?:\s*[/-]\s*(\d{4}))?$/)
    return match
      ? { value, number: Number(match[1]), year: match[2] ? Number(match[2]) : null }
      : null
  })

  if (parsed.every(Boolean)) {
    parsed.sort((first, second) => {
      if (first.year !== second.year) return (first.year ?? 0) - (second.year ?? 0)
      return first.number - second.number
    })
    const sameYear = parsed.every((act) => act.year === parsed[0].year)
    const consecutive = parsed.every(
      (act, index) => index === 0 || act.number === parsed[index - 1].number + 1,
    )
    if (sameYear && consecutive) {
      const suffix = parsed[0].year ? `/${parsed[0].year}` : ''
      return `${parsed[0].number} – ${parsed[parsed.length - 1].number}${suffix}`
    }
    return parsed.map((act) => act.value).join(', ')
  }

  return actNumbers.join(', ')
}
