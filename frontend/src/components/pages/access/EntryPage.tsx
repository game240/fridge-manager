import { useState } from 'react';
import { Check, Refrigerator } from 'lucide-react';
import { api, User } from '../../../api';

type EntryValue = { accessCode: string; userId: number; userName: string };

export function EntryPage({ onReady }: { onReady: (value: EntryValue) => void }) {
  const [code, setCode] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [newName, setNewName] = useState('');
  const [color, setColor] = useState('#2563EB');
  async function verify() {
    setError('');
    try {
      const enteredCode = code.trim();
      const result = await api.verify(enteredCode);
      if (!result.valid) throw new Error('입장 코드가 올바르지 않습니다.');
      setUsers(await api.users(enteredCode));
      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '입장할 수 없습니다.');
    }
  }
  async function create() {
    try {
      const user = await api.createUser(newName.trim(), color, code.trim());
      onReady({ accessCode: code.trim(), userId: user.id, userName: user.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : '사용자를 만들 수 없습니다.');
    }
  }
  return (
    <main className="min-h-screen max-w-[480px] mx-auto bg-[#fbfcfa] px-7 pt-[11vh] pb-10 md:mt-[30px] md:min-h-[calc(100vh-60px)] md:rounded-3xl">
      <div className="grid place-items-center w-[52px] h-[52px] mb-[34px] rounded-[14px] bg-[#173e35] text-white">
        <Refrigerator size={26} />
      </div>
      <p className="m-0 text-[11px] font-extrabold tracking-[0.14em] text-[#759086]">
        공용 냉장고 반출입 관리 체계
      </p>
      <h1>
        우리 냉장고를
        <br />
        <em>가볍게</em> 관리해요
      </h1>
      {!verified ? (
        <div className="grid gap-3.5 mt-[42px]">
          <label>
            공용 입장 코드
            <input
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="입장 코드"
              onKeyDown={(event) => event.key === 'Enter' && verify()}
            />
          </label>
          <button
            className="flex w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
            onClick={verify}
          >
            냉장고 들어가기
          </button>
        </div>
      ) : (
        <div className="grid gap-3.5 mt-[42px]">
          <label>
            나는 누구인가요
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">이름을 선택하세요</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <button
              className="flex w-full items-center justify-center gap-2.25 rounded-xl bg-[#173e35] px-[18px] py-3.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
              onClick={() => {
                const user = users.find((item) => String(item.id) === selected)!;
                onReady({ accessCode: code, userId: user.id, userName: user.name });
              }}
            >
              이 이름으로 시작하기 <Check size={18} />
            </button>
          )}
          <div className="flex flex-wrap items-center gap-[7px] text-[12px] text-[#89968f]">
            <span>새 이름</span>
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="이름"
            />
            <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
            <button
              className="rounded-[10px] border border-[#dce5e0] bg-white px-3.5 py-2.5"
              onClick={create}
            >
              추가
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-[13px] text-[#c24545]">{error}</p>}
    </main>
  );
}
