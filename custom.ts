/**
 * AI & Web Serial Gateway Extension
 */
//% color="#2E7D32" icon="\uf1e0" block="Serial Gateway"
namespace serialGateway {

    let responseHandler: (data: string) => void = null;
    let keyComboHandler: (modifier: string, key: string) => void = null;

    /**
     * מגדיר את כתובת היעד (URL) או נתיב ה-API שהמחשב צריך לפנות אליו
     */
    //% block="גש לכתובת %url"
    //% url.defl="https://example.com"
    export function setTargetUrl(url: string): void {
        serial.writeLine("NET_URL:" + url);
    }

    /**
     * שולח נתון מסוג מחרוזת (טקסט), ומגדיר האם הפעולה מצריכה תשובה מהשרת
     */
    //% block="שלח מחרוזת: מפתח %key ערך %value | %wait_response"
    //% wait_response.shadow="toggleOnOff"
    //% wait_response.defl=true
    export function sendString(key: string, value: string, wait_response: boolean): void {
        let expectRes = wait_response ? "1" : "0";
        serial.writeLine("NET_DATA:str:" + key + "=" + value + "|" + expectRes);
    }

    /**
     * שולח נתון מסוג מספר
     */
    //% block="שלח מספר: מפתח %key ערך %value"
    export function sendNumber(key: string, value: number): void {
        serial.writeLine("NET_DATA:num:" + key + "=" + value.toString());
    }

    /**
     * שולח נתון מסוג ערך בוליאני (נכון/לא נכון)
     */
    //% block="שלח ערך: מפתח %key ערך %value"
    export function sendBoolean(key: string, value: boolean): void {
        serial.writeLine("NET_DATA:bool:" + key + "=" + (value ? "true" : "false"));
    }

    /**
     * שולח תמונה של המיקרוביט (מטריצת הלדים 5x5) כטקסט בינארי של 0 ו-1
     */
    //% block="שלח תמונת לדים: מפתח %key ערך %image"
    export function sendImage(key: string, image: Image): void {
        let imgStr = "";
        for (let y = 0; y < 5; y++) {
            for (let x = 0; x < 5; x++) {
                imgStr += image.pixel(x, y) ? "1" : "0";
            }
        }
        serial.writeLine("NET_DATA:img:" + key + "=" + imgStr);
    }

    /**
     * מודיע למחשב שבוצעה הקלטת שמע ומבקש ממנו להתייחס אליה
     */
    //% block="שלח חיווי צליל מוקלט: מפתח %key"
    export function sendAudioEvent(key: string): void {
        serial.writeLine("NET_DATA:audio_trigger:" + key + "=AUDIO_READY");
    }

    /**
     * מבקש מהמחשב לפתוח או להריץ קוד HTML/JS בדפדפן
     */
    //% block="הפעל קוד HTML %htmlCode"
    //% htmlCode.defl="<h1>Hello from micro:bit</h1>"
    export function launchHtml(htmlCode: string): void {
        serial.writeLine("NET_HTML:" + htmlCode);
    }

    /**
     * מבקש מהמחשב לחלץ את הטקסט הקיים באתר אינטרנט ולהציג אותו בגלילה על מסך המיקרוביט
     * @param url כתובת האתר הנבחר
     */
    //% block="הצג אתר %url על מסך המיקרוביט"
    //% url.defl="https://example.com"
    export function showWebsite(url: string): void {
        serial.writeLine("NET_GET_SITE_TEXT:" + url);
    }

    /**
     * פקודה לביצוע השליחה בפועל (Trigger) לאחר שכל הנתונים והכתובת הוגדרו
     */
    //% block="בצע פנייה (Send)"
    export function triggerFetch(): void {
        serial.writeLine("NET_ACTION:FETCH");
    }

    /**
     * בלוק אירוע שמופעל כאשר חוזרים נתונים מהמחשב
     */
    //% block="כאשר מתקבלים נתונים חזרה"
    //% draggableParameters="reporter"
    export function onResponseReceived(handler: (responseData: string) => void) {
        responseHandler = handler;
    }

    /**
     * בלוק אירוע שמופעל כאשר נלחץ שילוב מקשים במחשב (למשל CTRL + A)
     */
    //% block="כאשר במחשב נלחץ שילוב מקשים"
    //% draggableParameters="reporter"
    export function onKeyComboPressed(handler: (modifier: string, key: string) => void) {
        keyComboHandler = handler;
    }

    // לולאת האזנה ברקע לתשובות ואירועים מהמחשב
    basic.forever(function () {
        let line = serial.readLine();
        if (line.isEmpty()) return;

        // 1. טיפול בתשובות רשת כלליות מהמחשב
        if (line.includes("NET_RES:")) {
            let response = line.replace("NET_RES:", "");
            if (responseHandler) {
                responseHandler(response);
            }
        }

        // 2. טיפול בקבלת טקסט מנוקה של אתר אינטרנט והצגתו על המסך
        if (line.includes("PC_SITE_TEXT:")) {
            let siteText = line.replace("PC_SITE_TEXT:", "");
            basic.showString(siteText);
        }

        // 3. טיפול בלחיצות מקשים מהמחשב (פורמט צפוי: PC_KEY:CTRL+A)
        if (line.includes("PC_KEY:")) {
            let combo = line.replace("PC_KEY:", "");
            let parts = combo.split("+");
            if (parts.length == 2) {
                let modifier = parts[0]; // CTRL או ALT
                let key = parts[1];      // האות
                if (keyComboHandler) {
                    keyComboHandler(modifier, key);
                }
            }
        }

        basic.pause(30);
    });
}
