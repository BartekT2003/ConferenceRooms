import { test, expect } from '@playwright/test'

const FAKE_USER = {
  token: 'fake-jwt',
  email: 'admin@firma.pl',
  firstName: 'Admin',
  lastName: 'User',
  role: 'Admin',
}

const FAKE_ROOMS = [
  {
    id: 1,
    name: 'Sala Alpha',
    building: 'A',
    floor: '1',
    capacity: 10,
    equipment: '["projector","whiteboard"]',
    description: 'Sala testowa nr 1',
    thumbnailUrl: null,
  },
]

test.describe('Sale konferencyjne', () => {
  test.beforeEach(async ({ page }) => {
    // Wstrzyknięcie tokenu do localStorage — symulacja zalogowanego użytkownika
    await page.addInitScript((user) => {
      localStorage.setItem('token', user.token)
      localStorage.setItem('user', JSON.stringify(user))
    }, FAKE_USER)

    // Mock listy sal konferencyjnych
    await page.route(/\/api\/rooms(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(FAKE_ROOMS),
      })
    )

    await page.goto('/')
  })

  test('strona sal wyświetla filtry wyszukiwania i listę sal', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Sale konferencyjne' })).toBeVisible()

    // Filtry
    await expect(page.getByRole('combobox').first()).toBeVisible()
    await expect(page.getByPlaceholder('np. 10')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Szukaj' })).toBeVisible()

    // Sala z mockowanych danych powinna być widoczna
    await expect(page.getByText('Sala Alpha')).toBeVisible()
  })

  test('kliknięcie w kartę sali otwiera stronę szczegółów z formularzem rezerwacji', async ({
    page,
  }) => {
    // Mock endpointów wymaganych przez stronę szczegółów
    await page.route(/\/api\/rooms\/\d+\/availability/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ isAvailable: true }),
      })
    )
    await page.route(/\/api\/rooms\/\d+$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(FAKE_ROOMS[0]),
      })
    )
    await page.route(/\/api\/reservations/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    )

    await page.locator('a[href^="/rooms/"]').first().click()

    await expect(page).toHaveURL(/\/rooms\/\d+/)
    await expect(page.getByRole('heading', { name: 'Zarezerwuj salę' })).toBeVisible()
    await expect(page.getByPlaceholder('np. Daily standup')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Zarezerwuj salę' })).toBeVisible()
  })
})
