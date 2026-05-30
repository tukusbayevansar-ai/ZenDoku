import { NextResponse } from 'next/server';
import Stripe from 'stripe'; 

// Инициализируем Stripe и добавляем "as any", чтобы TypeScript не ругался на дату
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock', {
  apiVersion: '2023-10-16' as any, 
});

export async function POST() {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'ZenDoku Pro 👑',
              description: 'Безлимитный AI-Тренер, кастомные скины и статистика',
            },
            unit_amount: 499, // $4.99
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: 'http://localhost:3000/?success=true',
      cancel_url: 'http://localhost:3000/?canceled=true',
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Ошибка Stripe:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}