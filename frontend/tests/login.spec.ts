import { test, expect } from '@playwright/test'

test.describe('Logowanie', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
  })

  test('strona logowania wyświetla formularz i nagłówek aplikacji', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'RoomBook' })).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Zaloguj się' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Zarejestruj się' })).toBeVisible()
  })

  test('niepoprawne dane logowania wyświetlają komunikat o błędzie', async ({ page }) => {
    await page.locator('input[type="email"]').fill('nieistnieje@test.pl')
    await page.locator('input[type="password"]').fill('ZleHaslo99!')
    await page.getByRole('button', { name: 'Zaloguj się' }).click()

    await expect(page.getByText(/błąd logowania/i)).toBeVisible()
  })

  test('kliknięcie linku "Zarejestruj się" przenosi na stronę rejestracji', async ({ page }) => {
    await page.getByRole('link', { name: 'Zarejestruj się' }).click()

    await expect(page).toHaveURL(/\/register/)
    await expect(page.getByRole('heading', { name: 'Utwórz konto' })).toBeVisible()
    await expect(page.locator('input[type="text"]').first()).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })

  test('poprawne dane logowania przekierowują na listę sal konferencyjnych', async ({ page }) => {
    // Mockujemy odpowiedź API — test nie zależy od dostępności backendu
    await page.route(/\/auth\/login/, route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'fake-jwt', email: 'admin@firma.pl', firstName: 'Admin', role: 'Admin' }),
      })
    )
    await page.route(/\/api\/rooms(\?.*)?$/, route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 1, name: 'Sala Alpha', building: 'A', floor: '1', capacity: 10, equipment: '[]', description: '' },
        ]),
      })
    )

    await page.locator('input[type="email"]').fill('admin@firma.pl')
    await page.locator('input[type="password"]').fill('Admin@123')
    await page.getByRole('button', { name: 'Zaloguj się' }).click()

    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { name: 'Sale konferencyjne' })).toBeVisible()
  })
})
