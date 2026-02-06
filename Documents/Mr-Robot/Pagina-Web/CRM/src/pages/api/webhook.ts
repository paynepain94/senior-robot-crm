export const prerender = false; // Ensure SSR

import type { APIRoute } from 'astro';
import { supabase } from '../../lib/supabase';
import { z } from 'zod';

// Schema Validation
const leadSchema = z.object({
    nombre: z.string().min(1, "El nombre es obligatorio"),
    telefono: z.string().min(1, "El teléfono es obligatorio"),
    plataforma: z.enum(['WA', 'IG']),
    foto_referencia_url: z.string().url().optional().nullable(),
    notas: z.string().optional()
});

export const POST: APIRoute = async ({ request }) => {
    try {
        // 1. Validate API Key from Headers
        const apiKey = request.headers.get('x-api-key');
        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'Falta la API Key' }), { status: 401 });
        }

        // 2. Check API Key in Database (Config table)
        const { data: configData, error: configError } = await supabase
            .from('config')
            .select('value')
            .eq('key', 'webhook_api_key')
            .single();

        if (configError || !configData || configData.value !== apiKey) {
            return new Response(JSON.stringify({ error: 'API Key inválida' }), { status: 403 });
        }

        // 3. Parse and Validate Body
        const body = await request.json();
        const result = leadSchema.safeParse(body);

        if (!result.success) {
            return new Response(JSON.stringify({ error: 'Datos inválidos', details: result.error.errors }), { status: 400 });
        }

        const leadData = result.data;
        let finalFotoUrl = leadData.foto_referencia_url || null;

        // 4. Handle Image Upload (Persistence)
        if (leadData.foto_referencia_url) {
            try {
                const imageResponse = await fetch(leadData.foto_referencia_url);
                if (imageResponse.ok) {
                    const blob = await imageResponse.blob();
                    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;

                    const { data: uploadData, error: uploadError } = await supabase
                        .storage
                        .from('leads-images')
                        .upload(fileName, blob, {
                            contentType: imageResponse.headers.get('content-type') || 'image/jpeg'
                        });

                    if (!uploadError && uploadData) {
                        const { data: publicUrlData } = supabase
                            .storage
                            .from('leads-images')
                            .getPublicUrl(uploadData.path);

                        finalFotoUrl = publicUrlData.publicUrl;
                    } else {
                        console.error('Error subiendo imagen a Storage:', uploadError);
                    }
                }
            } catch (imgErr) {
                console.error('Error procesando imagen:', imgErr);
            }
        }

        // 5. Insert into Supabase
        const { data, error } = await supabase
            .from('leads')
            .insert([
                {
                    nombre: leadData.nombre,
                    telefono: leadData.telefono,
                    plataforma: leadData.plataforma,
                    status: 'Nuevo', // Default status
                    foto_referencia_url: finalFotoUrl,
                    notas: leadData.notas || ''
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Error insertando lead:', error);
            return new Response(JSON.stringify({ error: 'Error interno guardando el lead' }), { status: 500 });
        }

        return new Response(JSON.stringify({ success: true, lead: data }), { status: 201 });

    } catch (err) {
        console.error('Webhook Error:', err);
        return new Response(JSON.stringify({ error: 'Error del servidor' }), { status: 500 });
    }
};
