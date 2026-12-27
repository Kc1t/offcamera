import importlib.util
from pathlib import Path
import unittest

ARQUIVO = Path(__file__).resolve().parents[1] / 'voz' / 'cortar-silencio.py'
SPEC = importlib.util.spec_from_file_location('cortar', ARQUIVO)
CORTAR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CORTAR)


class Remapeamento(unittest.TestCase):
    def test_cortes_removem_cabeca_e_pausas_sem_mutar_palavras(self):
        palavras = [{'w': 'Olá', 'i': 1.2, 'f': 1.5}, {'p': 'mundo', 'i': 4, 'f': 5}]
        emendas = [{'cortado_de_s': 2, 'cortado_ate_s': 3}]
        resultado = CORTAR.remapear(palavras, emendas, 1, 4)
        self.assertEqual(resultado[0], {'w': 'Olá', 'p': 'Olá', 'i': .2, 'f': .5})
        self.assertEqual(resultado[1], {'w': 'mundo', 'p': 'mundo', 'i': 2, 'f': 3})
        self.assertEqual(palavras[0]['i'], 1.2)

    def test_tempo_invertido_ou_nao_finito_falha_antes_da_saida(self):
        for inicio, fim in [(2, 1), (-1, 2), (float('nan'), 1)]:
            with self.assertRaises(ValueError):
                CORTAR.remapear([{'w': 'voz', 'i': inicio, 'f': fim}], [], 0, 3)

    def test_palavra_que_atravessa_um_corte_preserva_extremos_restantes(self):
        resultado = CORTAR.remapear([{'p': 'voz', 'i': 1, 'f': 4}], [{'cortado_de_s': 2, 'cortado_ate_s': 3}], 0, 4)
        self.assertEqual((resultado[0]['i'], resultado[0]['f']), (1, 3))


if __name__ == '__main__':
    unittest.main()
