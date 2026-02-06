
import { defineAction } from 'astro:actions';
import { z } from 'zod';
import { supabase } from '../lib/supabase';

export const server = {
    updateStatus: defineAction({
        accept: 'json',
        input: z.object({
            id: z.string(),
            status: z.enum(['Nuevo', 'Cotizado', 'Cita Agendada', 'Finalizado']),
        }),
        handler: async (input) => {
            const { id, status } = input;

            const { data, error } = await supabase
                .from('leads')
                .update({ status })
                .eq('id', id)
                .select()
                .single();

            if (error) {
                throw new Error(error.message);
            }

            return data;
        },
    }),
};
