# Clima Agora

Site para consultar as condições climáticas atuais e a previsão de cinco dias por cidade.

## Como a API é consumida

1. Ao enviar o formulário, o JavaScript consulta a API de geocodificação da Open-Meteo (`geocoding-api.open-meteo.com/v1/search`) com o nome da cidade, idioma português e limite de um resultado.
2. O resultado fornece latitude e longitude, usadas na API de previsão (`api.open-meteo.com/v1/forecast`).
3. A previsão solicita dados atuais e diários para cinco dias, no fuso horário da cidade, com temperatura em Celsius e velocidade do vento em km/h.
4. O `fetch` lê o JSON retornado e atualiza a página com temperatura, sensação térmica, umidade, vento, chance de chuva e previsão diária. Os códigos meteorológicos WMO são convertidos em descrições e ícones.

## Tecnologias

- HTML5 para a estrutura da página
- CSS3 para o layout responsivo e a interface
- JavaScript (Fetch API, `URL` e `URLSearchParams`) para consultar a API e renderizar os dados
- Open-Meteo Geocoding API e Weather Forecast API

## Executar localmente

Abra `index.html` em um navegador ou use uma extensão como Live Server no VS Code.
