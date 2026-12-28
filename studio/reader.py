# -*- coding: utf-8 -*-
"""
Telegram Worklog Collector for Studio
Сборщик рабочих материалов и ссылок из Telegram-чатов за выбранный месяц.
"""

import os
import sys
import json
import base64
import asyncio
import datetime
import re
from io import BytesIO
from urllib.parse import quote

try:
    from telethon import TelegramClient
    from telethon.tl.types import MessageMediaPhoto, MessageMediaDocument
    from PIL import Image
    import urllib.request
except ImportError:
    print("Необходимые библиотеки не установлены.")
    print("Выполните: pip install telethon pillow")
    sys.exit(1)

CONFIG_FILE = 'telegram-config.json'
CHATS_FILE = 'chats.json'


def load_config():
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    print("=== ПЕРВЫЙ ЗАПУСК: НАСТРОЙКА TELEGRAM API ===")
    print("Получите API ID и API Hash на https://my.telegram.org/apps")
    api_id = input("Введите API ID: ").strip()
    api_hash = input("Введите API HASH: ").strip()
    cfg = {'api_id': int(api_id), 'api_hash': api_hash}
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(cfg, f, indent=2)
    return cfg


def load_target_chats():
    if os.path.exists(CHATS_FILE):
        with open(CHATS_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            elif isinstance(data, dict) and 'chats' in data:
                return data['chats']
    template = [
        "Капитаны будущего",
        "Наш Новый Год",
        "Консьерж"
    ]
    with open(CHATS_FILE, 'w', encoding='utf-8') as f:
        json.dump(template, f, ensure_ascii=False, indent=2)
    print(f"Создан шаблон {CHATS_FILE}. Добавьте в него точные названия чатов или @username.")
    return template


def get_yandex_disk_preview(url):
    try:
        api_url = 'https://cloud-api.yandex.net/v1/disk/public/resources?preview_size=M&public_key=' + quote(url)
        req = urllib.request.Request(api_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        p = data.get('preview')
        if not p and '_embedded' in data and 'items' in data['_embedded']:
            for it in data['_embedded']['items']:
                if it.get('preview'):
                    p = it['preview']
                    break
        if p:
            req_img = urllib.request.Request(p, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req_img, timeout=5) as r_img:
                img_bytes = r_img.read()
                return 'data:image/jpeg;base64,' + base64.b64encode(img_bytes).decode('ascii')
    except Exception:
        pass
    return None


def compress_image_to_base64(img_bytes, max_w=560, max_h=315):
    try:
        img = Image.open(BytesIO(img_bytes))
        img = img.convert('RGB')
        img.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
        out = BytesIO()
        img.save(out, format='JPEG', quality=80)
        return 'data:image/jpeg;base64,' + base64.b64encode(out.getvalue()).decode('ascii')
    except Exception:
        return None


async def main():
    cfg = load_config()
    target_chats = load_target_chats()
    
    period = input("Введите месяц сбора (например, 2026-12) [по умолчанию 2026-12]: ").strip()
    if not period:
        period = '2026-12'
        
    year, month = map(int, period.split('-'))
    start_date = datetime.datetime(year, month, 1, 0, 0, 0, tzinfo=datetime.timezone.utc)
    if month == 12:
        end_date = datetime.datetime(year + 1, 1, 1, 0, 0, 0, tzinfo=datetime.timezone.utc)
    else:
        end_date = datetime.datetime(year, month + 1, 1, 0, 0, 0, tzinfo=datetime.timezone.utc)

    session_path = os.path.join(os.path.expanduser('~'), '.studio-worklog', 'session')
    os.makedirs(os.path.dirname(session_path), exist_ok=True)
    
    client = TelegramClient(session_path, cfg['api_id'], cfg['api_hash'])
    await client.start()
    
    me = await client.get_me()
    print(f"Авторизован как: {me.first_name} (@{me.username or 'без юзернейма'})")
    
    collected_items = []
    status_log = []

    dialogs = await client.get_dialogs()
    matched_dialogs = []
    
    for d in dialogs:
        title = d.name or ''
        uname = getattr(d.entity, 'username', '') or ''
        for tc in target_chats:
            tc_clean = tc.lstrip('@').lower()
            if tc_clean == uname.lower() or tc.lower() in title.lower():
                matched_dialogs.append((d, tc))
                break
                
    if not matched_dialogs:
        print("Не найдено ни одного подходящего чата из chats.json!")
        print("Доступные вам чаты (первые 20):")
        for d in dialogs[:20]:
            print(f"  - {d.name} (@{getattr(d.entity, 'username', '')})")
        await client.disconnect()
        return

    print(f"Найдено чатов для обработки: {len(matched_dialogs)}")

    for d, tag in matched_dialogs:
        chat_title = d.name
        print(f"Обработка: \"{chat_title}\"...")
        count = 0
        async for msg in client.iter_messages(d.entity, offset_date=end_date):
            if msg.date < start_date:
                break
            
            is_outgoing = msg.out
            text = msg.text or ''
            urls = []
            
            found_urls = re.findall(r'https?://[^\s]+', text)
            for u in found_urls:
                u_clean = u.rstrip('.,)>"\'')
                urls.append(u_clean)

            has_media = msg.photo or msg.video or msg.document
            
            if not urls and not has_media:
                continue

            thumb_b64 = None
            
            # 1. Проверяем ссылки на Я.Диск
            for u in urls:
                if 'disk.yandex.' in u:
                    thumb_b64 = get_yandex_disk_preview(u)
                    if thumb_b64:
                        break

            # 2. Если ссылки нет или яндекс не отдал превью, пробуем превью из Telegram
            if not thumb_b64 and has_media:
                try:
                    thumb_buf = await client.download_media(msg, thumb=-1, file=bytes)
                    if thumb_buf:
                        thumb_b64 = compress_image_to_base64(thumb_buf)
                except Exception:
                    pass

            item = {
                'id': f'{d.id}_{msg.id}',
                'chat': chat_title,
                'date': msg.date.strftime('%Y-%m-%d %H:%M'),
                'out': is_outgoing,
                'file': urls[0].split('/')[-1] if urls else (getattr(msg.file, 'name', None) or 'Медиа'),
                'url': urls[0] if urls else '',
                'context': [text.strip()] if text.strip() else [],
                'thumb': thumb_b64
            }
            collected_items.append(item)
            count += 1

        status_msg = f"{chat_title}: найдено {count} подходящих сообщений"
        print(f"  ✓ {status_msg}")
        status_log.append(status_msg)

    out_file = f"telegram-{period}.json"
    res_data = {
        'period': period,
        'status': status_log,
        'items': collected_items
    }
    
    with open(out_file, 'w', encoding='utf-8') as f:
        json.dump(res_data, f, ensure_ascii=False, indent=2)
        
    print(f"\nГотово! Собрано {len(collected_items)} материалов.")
    print(f"Файл сохранен: {os.path.abspath(out_file)}")
    print("Теперь этот файл можно импортировать в Studio нажатием кнопки «Импорт JSON».")
    await client.disconnect()

if __name__ == '__main__':
    asyncio.run(main())
