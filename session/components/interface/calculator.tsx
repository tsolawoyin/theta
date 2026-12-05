"use client";

import { useState, useCallback, useEffect } from "react";
import { X, Delete } from "lucide-react";
import { create, all } from "mathjs";
import {
  Drawer,
  DrawerContent,
  DrawerClose,
  DrawerOverlay,
  DrawerPortal,
} from "@/components/ui/drawer";

const math = create(all);

interface CalculatorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Operator = "+" | "-" | "*" | "/" | null;

export default function Calculator({ open, onOpenChange }: CalculatorProps) {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [operator, setOperator] = useState<Operator>(null);
  const [prevValue, setPrevValue] = useState<string | null>(null);

  const inputDigit = useCallback((digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? digit : display + digit);
    }
  }, [display, waitingForOperand]);

  const inputDot = useCallback(() => {
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (display.indexOf(".") === -1) {
      setDisplay(display + ".");
    }
  }, [display, waitingForOperand]);

  const clearAll = useCallback(() => {
    setDisplay("0");
    setExpression("");
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  }, []);

  const deleteDigit = useCallback(() => {
    if (waitingForOperand) return;
    if (display.length === 1) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  }, [display, waitingForOperand]);

  const performOperation = useCallback((nextOperator: Operator) => {
    const inputValue = parseFloat(display);

    if (prevValue === null) {
      setPrevValue(display);
    } else if (operator) {
      const currentValue = prevValue || "0";
      const result = compute(currentValue, inputValue, operator);
      setDisplay(String(result));
      setPrevValue(String(result));
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);

    if (nextOperator === "*") {
      setExpression(
        (prevValue !== null && operator ? `${prevValue} × ${display}` : display) + " ×"
      );
    } else if (nextOperator === "/") {
      setExpression(
        (prevValue !== null && operator ? `${prevValue} ÷ ${display}` : display) + " ÷"
      );
    } else if (nextOperator === "+") {
      setExpression(
        (prevValue !== null && operator ? `${prevValue} + ${display}` : display) + " +"
      );
    } else if (nextOperator === "-") {
      setExpression(
        (prevValue !== null && operator ? `${prevValue} − ${display}` : display) + " −"
      );
    }
  }, [display, operator, prevValue]);

  const compute = (first: string, second: number, op: Operator): number => {
    const a = parseFloat(first);
    const b = second;
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        return b === 0 ? 0 : a / b;
      default:
        return second;
    }
  };

  const handleEquals = useCallback(() => {
    const inputValue = parseFloat(display);

    if (prevValue !== null && operator) {
      const result = compute(prevValue, inputValue, operator);
      setDisplay(String(result));
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(true);
      
      let opSymbol = operator === "*" ? "×" : operator === "/" ? "÷" : operator === "-" ? "−" : "+";
      setExpression(`${prevValue} ${opSymbol} ${display}`);
    }
  }, [display, operator, prevValue]);

  const percent = useCallback(() => {
    const value = parseFloat(display) / 100;
    setDisplay(String(value));
  }, [display]);

  const square = useCallback(() => {
    try {
      const result = math.pow(parseFloat(display), 2);
      setDisplay(String(result));
      setExpression(`(${display})²`);
    } catch {
      // ignore
    }
  }, [display]);

  const sqrt = useCallback(() => {
    try {
      const result = math.sqrt(parseFloat(display));
      setDisplay(String(result));
      setExpression(`√(${display})`);
    } catch {
      // ignore
    }
  }, [display]);

  const toggleSign = useCallback(() => {
    const value = parseFloat(display);
    setDisplay(String(value * -1));
  }, [display]);

  useEffect(() => {
    if (!open) {
      clearAll();
    }
  }, [open, clearAll]);

  const insertParens = useCallback((paren: string) => {
    if (waitingForOperand || display === "0") {
      setDisplay(paren);
      setWaitingForOperand(false);
    } else {
      setDisplay(display + paren);
    }
  }, [display, waitingForOperand]);

  const formatDisplay = (val: string) => {
    if (val.length > 12) {
      const num = parseFloat(val);
      if (isNaN(num)) return val;
      return num.toExponential(6);
    }
    return val;
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" modal={false}>
      <DrawerPortal>
        <DrawerOverlay className="hidden" />
        <DrawerContent
          className="bottom-0 left-0 right-0 top-auto mx-0 h-auto max-h-[90dvh] w-full rounded-t-[28px] border-t border-[#26322B] bg-[#0D1210] p-0 data-[swipe-direction=down]:rounded-t-[28px] pointer-events-auto"
        >
          <div className="flex flex-col px-4 pb-4.5 pt-2.5">
            <span className="mx-auto h-1 w-10 rounded-full bg-[#26322B]" />
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-display text-[20px] font-bold tracking-[-0.3px] text-[#EAF0EB]">
                Calculator
              </span>
              <DrawerClose
                aria-label="Close calculator"
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[#93A399] hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </DrawerClose>
            </div>
            <div className="mt-0.5 flex min-h-23 flex-col items-end justify-end gap-0.5 rounded-[18px] border border-[#26322B] bg-[#151C18] px-4 py-3">
              <span className="text-[15px] tracking-[0.5px] text-[#93A399]">
                {expression}
              </span>
              <span className="font-display text-[44px] font-bold leading-[1.1] tracking-[-1px] text-[#EAF0EB]">
                {formatDisplay(display)}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              <CalcButton onClick={sqrt} aria-label="square root">√</CalcButton>
              <CalcButton onClick={square} aria-label="square">x²</CalcButton>
              <CalcButton onClick={() => insertParens("(")}>(</CalcButton>
              <CalcButton onClick={() => insertParens(")")}>)</CalcButton>

              <CalcButton onClick={clearAll} className="text-[#FF8467] font-bold text-[20px]">C</CalcButton>
              <CalcButton onClick={deleteDigit} aria-label="delete" className="text-[22px]">
                <Delete className="h-5 w-5" />
              </CalcButton>
              <CalcButton onClick={percent} className="bg-[#0E2A19] border-[#1B5E34] text-[#4ADE80] text-[24px]">%</CalcButton>
              <CalcButton onClick={() => performOperation("/")} aria-label="divide" className="bg-[#0E2A19] border-[#1B5E34] text-[#4ADE80] text-[24px]">÷</CalcButton>

              <CalcButton onClick={() => inputDigit("7")} className="text-[22px]">7</CalcButton>
              <CalcButton onClick={() => inputDigit("8")} className="text-[22px]">8</CalcButton>
              <CalcButton onClick={() => inputDigit("9")} className="text-[22px]">9</CalcButton>
              <CalcButton onClick={() => performOperation("*")} aria-label="multiply" className="bg-[#0E2A19] border-[#1B5E34] text-[#4ADE80] text-[24px]">×</CalcButton>

              <CalcButton onClick={() => inputDigit("4")} className="text-[22px]">4</CalcButton>
              <CalcButton onClick={() => inputDigit("5")} className="text-[22px]">5</CalcButton>
              <CalcButton onClick={() => inputDigit("6")} className="text-[22px]">6</CalcButton>
              <CalcButton onClick={() => performOperation("-")} aria-label="minus" className="bg-[#0E2A19] border-[#1B5E34] text-[#4ADE80] text-[24px]">−</CalcButton>

              <CalcButton onClick={() => inputDigit("1")} className="text-[22px]">1</CalcButton>
              <CalcButton onClick={() => inputDigit("2")} className="text-[22px]">2</CalcButton>
              <CalcButton onClick={() => inputDigit("3")} className="text-[22px]">3</CalcButton>
              <CalcButton onClick={() => performOperation("+")} aria-label="plus" className="bg-[#0E2A19] border-[#1B5E34] text-[#4ADE80] text-[24px]">+</CalcButton>

              <CalcButton onClick={toggleSign} aria-label="plus or minus" className="text-[22px]">±</CalcButton>
              <CalcButton onClick={() => inputDigit("0")} className="text-[22px]">0</CalcButton>
              <CalcButton onClick={inputDot} className="text-[22px]">.</CalcButton>
              <CalcButton onClick={handleEquals} aria-label="equals" className="bg-[#15803D] text-white font-bold text-[26px] border-none">=</CalcButton>
            </div>
            {/* <span className="mt-2.5 text-center text-[12px] text-[#93A399]">
              Your answer is not changed. Close to go back to the question.
            </span> */}
          </div>
        </DrawerContent>
      </DrawerPortal>
    </Drawer>
  );
}

function CalcButton({
  children,
  onClick,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-13 items-center justify-center rounded-[14px] border border-[#26322B] bg-[#151C18] font-semibold text-[#EAF0EB] transition-colors hover:bg-[#1A221D] active:scale-[0.98] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
